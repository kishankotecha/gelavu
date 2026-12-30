import { BadRequestException, Injectable, NotFoundException, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { repoOf, runInTransaction } from '../../common/database';
import {
  Tournament,
  TournamentStatus,
} from '../../database/entities/tournament.entity';
import { City } from '../../database/entities/city.entity';
import { Sport } from '../../database/entities/sport.entity';
import { User } from '../../database/entities/user.entity';
import { HostProfile } from '../../database/entities/host-profile.entity';
import { Payment, PaymentStatus } from '../../database/entities/payment.entity';
import { Payout, PayoutStatus } from '../../database/entities/payout.entity';
import {
  CreateTournamentDto,
  UpdateTournamentDto,
} from './dto/create-tournament.dto';
import {
  UUID_RE,
  applyTournamentUpdates,
  buildUniqueSlug,
  ensureCityByName,
  ensureDefaultSport,
  ensureSportByCode,
  listQueryForMode,
} from './tournaments.helpers';
import {
  PRIVATE_ROOM_PASS_RUPEES,
  isPrivateRoom,
  normalizeCommercialMode,
} from './commercial.helper';
import { NotificationsService } from '../notifications/notifications.service';
import { PricingService } from '../pricing/pricing.service';
import { User as AuthUser } from '../../database/entities/user.entity';
import { assertHostOrAdmin } from './access.helper';
import { verifyRazorpayPayment } from '../../common/razorpay-verify';

@Injectable()
export class TournamentsService implements OnModuleInit {
  constructor(
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(City)
    private readonly cityRepo: Repository<City>,
    @InjectRepository(Sport)
    private readonly sportRepo: Repository<Sport>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly pricing: PricingService,
  ) {}

  async onModuleInit() {
    await this.dataSource.query(
      'ALTER TABLE "tournaments" ADD COLUMN IF NOT EXISTS "date_edit_count" integer NOT NULL DEFAULT 0',
    );
  }

  async list(
    mode: 'public' | 'archived' | 'admin' | 'host' = 'public',
    hostUserId?: string,
    isAdmin = false,
    filters?: { sport?: string; city?: string; search?: string },
  ) {
    const query = listQueryForMode(mode);
    const rows = await this.tournamentRepo.find({
      ...query,
      ...(mode === 'host' && hostUserId && !isAdmin
        ? { where: { ...(query.where as object), host_id: hostUserId } }
        : {}),
      relations: { city: true, categories: true, sport: true },
    });

    // Auto-expire tournaments whose end date has already passed
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const expiredIds: string[] = [];
    for (const row of rows) {
      if (
        row.ends_at &&
        new Date(row.ends_at) < startOfToday &&
        (row.status === TournamentStatus.REGISTRATION_OPEN ||
          row.status === TournamentStatus.LIVE ||
          row.status === TournamentStatus.UPCOMING)
      ) {
        row.status = TournamentStatus.COMPLETED;
        expiredIds.push(row.id);
      }
    }
    if (expiredIds.length > 0) {
      await this.tournamentRepo
        .createQueryBuilder()
        .update(Tournament)
        .set({ status: TournamentStatus.COMPLETED })
        .whereInIds(expiredIds)
        .execute();
    }

    let filtered = rows;
    if (mode === 'public' && filters) {
      const sportFilter = filters.sport?.trim().toUpperCase();
      const cityFilter = filters.city?.trim().toLowerCase();
      const q = filters.search?.trim().toLowerCase();

      if (sportFilter && sportFilter !== 'ALL') {
        filtered = filtered.filter(
          (r) => (r.sport?.code || 'BADMINTON').toUpperCase() === sportFilter,
        );
      }
      if (cityFilter) {
        const CITY_ALIASES: Record<string, string[]> = {
          bengaluru: ['bengaluru', 'bangalore'],
          bangalore: ['bengaluru', 'bangalore'],
          mumbai: ['mumbai', 'bombay'],
          gurugram: ['gurugram', 'gurgaon'],
          kochi: ['kochi', 'cochin'],
          thiruvananthapuram: ['thiruvananthapuram', 'trivandrum'],
          'delhi ncr': ['delhi ncr', 'delhi', 'new delhi', 'noida', 'gurugram', 'faridabad'],
        };
        const aliases = CITY_ALIASES[cityFilter] || [cityFilter];
        filtered = filtered.filter((r) => {
          const cName = (r.city?.name || '').toLowerCase();
          const area = (r.area || '').toLowerCase();
          const addr = (r.address || '').toLowerCase();
          return aliases.some(
            (alias) =>
              cName.includes(alias) || area.includes(alias) || addr.includes(alias),
          );
        });
      }
      if (q) {
        filtered = filtered.filter((r) =>
          [
            r.title,
            r.venue_name,
            r.area,
            r.series,
            r.city?.name,
            r.sport?.name,
          ].some((v) => (v || '').toLowerCase().includes(q)),
        );
      }
    }

    return this.pricing.attachPublicOffers(filtered);
  }

  async getByIdOrSlug(idOrSlug: string) {
    const isUuid = UUID_RE.test(idOrSlug);
    const found = await this.tournamentRepo.findOne({
      where: isUuid
        ? { id: idOrSlug, is_suspended: false, status: Not(TournamentStatus.CANCELLED) }
        : { slug: idOrSlug, is_suspended: false, status: Not(TournamentStatus.CANCELLED) },
      relations: { city: true, categories: true },
    });
    if (!found) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    const [withOffer] = await this.pricing.attachPublicOffers([found]);
    return withOffer;
  }

  /**
   * Creates a tournament. City / sport ensure + tournament insert run
   * in one transaction so partial seed rows are never left behind.
   */
  async create(dto: CreateTournamentDto, hostUserId?: string) {
    if (!hostUserId) {
      throw new UnauthorizedException('Sign in as a host to create a tournament.');
    }
    const fallbackUser = await this.userRepo.findOne({
      where: { id: hostUserId },
      relations: { host_profile: true },
    });

    if (
      hostUserId &&
      fallbackUser &&
      !fallbackUser.roles?.includes('ADMIN') &&
      !fallbackUser.host_profile?.is_verified &&
      !fallbackUser.host_profile?.kyc_documents?.activationPayment?.paid
    ) {
      throw new BadRequestException(
        'Host Activation Payment (₹999 via Gelavu Razorpay) is required before creating a tournament.',
      );
    }

    if (!fallbackUser) {
      throw new NotFoundException('Host account not found.');
    }

    const startD = new Date(dto.startDate);
    const endD = new Date(dto.endDate);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    if (Number.isNaN(startD.getTime()) || Number.isNaN(endD.getTime())) {
      throw new BadRequestException('Invalid tournament start or end date.');
    }
    if (endD < startD) {
      throw new BadRequestException('Finals date cannot be earlier than start date.');
    }
    if (endD < startOfToday) {
      throw new BadRequestException('Tournament dates cannot be in the past.');
    }

    const isAdmin = Boolean(fallbackUser.roles?.includes('ADMIN'));
    const act = (fallbackUser.host_profile?.kyc_documents?.activationPayment ?? null) as {
      paid?: boolean;
      planName?: string;
      maxTournaments?: number;
      tournamentsUsed?: number;
      expiresAt?: string;
    } | null;

    if (!isAdmin) {
      if (act?.expiresAt && new Date(act.expiresAt) < new Date()) {
        throw new BadRequestException(
          'Your Host Studio subscription has expired. Renew or upgrade your plan to host more tournaments.',
        );
      }
      const maxTournaments = Number(act?.maxTournaments ?? 2);
      const used = Number(act?.tournamentsUsed ?? 0);
      if (used >= maxTournaments) {
        throw new BadRequestException(
          `You have used all ${maxTournaments} tournament slots on your ${act?.planName || 'Starter Pass'}. Upgrade to Monthly Pro or Annual Ace to host more.`,
        );
      }
    }

    return runInTransaction(this.dataSource, async (manager) => {
      const tournamentRepo = repoOf(manager, Tournament);
      const cityRepo = repoOf(manager, City);
      const sportRepo = repoOf(manager, Sport);
      const hostRepo = repoOf(manager, HostProfile);

      const [slug, sport, city] = await Promise.all([
        buildUniqueSlug(tournamentRepo, dto.title),
        ensureSportByCode(sportRepo, dto.sport),
        ensureCityByName(cityRepo, dto.city),
      ]);

      const saved = await tournamentRepo.save(
        tournamentRepo.create({
          slug,
          host_id: fallbackUser.id,
          sport_id: sport.id,
          city_id: city.id,
          title: dto.title,
          series: dto.tier ?? null,
          description: dto.rulesSummary ?? null,
          venue_name: dto.venueName,
          address: dto.address,
          area: dto.area ?? null,
          latitude: dto.lat ?? 12.9716,
          longitude: dto.lng ?? 77.5946,
          google_place_id: dto.placeId ?? null,
          starts_at: new Date(dto.startDate),
          ends_at: new Date(dto.endDate),
          registration_closes_at: new Date(dto.startDate),
          rules_summary: dto.fixtureFormat
            ? `${dto.rulesSummary ? `${dto.rulesSummary} ` : ''}[FORMAT:${dto.fixtureFormat}]`
            : (dto.rulesSummary ?? null),
          prize_pool: dto.prizePool,
          prize_breakdown: dto.prizeBreakdown ?? null,
          status: TournamentStatus.DRAFT,
          commercial_mode: normalizeCommercialMode(dto.commercialMode),
          room_pass_paid: false,
        }),
      );

      if (!isAdmin && fallbackUser.host_profile) {
        const hp = fallbackUser.host_profile;
        const currentAct = (hp.kyc_documents?.activationPayment ?? {}) as Record<string, unknown>;
        const nextUsed = Number(currentAct.tournamentsUsed ?? 0) + 1;
        hp.kyc_documents = {
          ...(hp.kyc_documents || {}),
          activationPayment: {
            ...currentAct,
            tournamentsUsed: nextUsed,
          },
        };
        await hostRepo.save(hp);
      }

      this.notifications.notifyRole('ADMIN', {
        type: 'TOURNAMENT_SUBMITTED',
        title: 'New tournament submitted',
        message: `${saved.title} is awaiting Boss approval.`,
        href: `/boss/tournaments/${saved.id}`,
        tournamentId: saved.id,
      });
      return saved;
    });
  }

  async updateById(id: string, dto: UpdateTournamentDto, user: AuthUser) {
    const existing = await this.getByIdOrSlug(id);
    assertHostOrAdmin(user, existing);

    const isAdmin = Boolean(user.roles?.includes('ADMIN'));
    if (!isAdmin) {
      const hasDateOrTitleChange =
        dto.startDate !== undefined ||
        dto.endDate !== undefined ||
        dto.title !== undefined;

      if (hasDateOrTitleChange) {
        const now = new Date();
        const isLockedLifecycle =
          existing.status === TournamentStatus.LIVE ||
          existing.status === TournamentStatus.COMPLETED ||
          existing.status === TournamentStatus.CANCELLED ||
          (existing.ends_at && new Date(existing.ends_at) < now);

        if (isLockedLifecycle) {
          throw new BadRequestException(
            'This tournament has already started or expired. Dates and title are locked — create a new tournament slot instead of reusing this one.',
          );
        }

        if (dto.endDate !== undefined && existing.ends_at) {
          const prevEnd = new Date(existing.ends_at).getTime();
          const nextEnd = new Date(dto.endDate).getTime();
          const maxShiftMs = 7 * 24 * 60 * 60 * 1000;
          if (nextEnd - prevEnd > maxShiftMs) {
            throw new BadRequestException(
              'Hosts can postpone an upcoming event by at most 7 days. Contact Gelavu Boss support for major reschedules.',
            );
          }
        }

        const startChanged =
          dto.startDate !== undefined &&
          (!existing.starts_at ||
            new Date(dto.startDate).toISOString().slice(0, 10) !==
              new Date(existing.starts_at).toISOString().slice(0, 10));
        const endChanged =
          dto.endDate !== undefined &&
          (!existing.ends_at ||
            new Date(dto.endDate).toISOString().slice(0, 10) !==
              new Date(existing.ends_at).toISOString().slice(0, 10));

        if (startChanged || endChanged) {
          const editsUsed = existing.date_edit_count ?? 0;
          if (editsUsed >= 2) {
            throw new BadRequestException(
              'Date edit limit reached (2/2 used). Tournament dates are now frozen — contact Gelavu Boss support for assistance.',
            );
          }
          existing.date_edit_count = editsUsed + 1;
        }
      }
    }

    applyTournamentUpdates(existing, dto);
    return this.tournamentRepo.save(existing);
  }

  async softDeleteById(id: string, user: AuthUser) {
    const existing = await this.getByIdOrSlug(id);
    assertHostOrAdmin(user, existing);
    return this.setSuspensionState(existing, TournamentStatus.CANCELLED, true, 'SOFT_DELETED', {
      deleted: true,
    });
  }

  async restoreById(id: string, user: AuthUser) {
    const existing = await this.findStrictById(id);
    assertHostOrAdmin(user, existing);
    return this.setSuspensionState(existing, TournamentStatus.REGISTRATION_OPEN, false, null, {
      restored: true,
    });
  }

  async approveById(id: string) {
    const existing = await this.findStrictById(id);
    if (isPrivateRoom(existing) && !existing.room_pass_paid) {
      throw new BadRequestException(
        `Private Room Pass (₹${PRIVATE_ROOM_PASS_RUPEES}) must be paid before "${existing.title}" can go live.`,
      );
    }
    const res = await this.setSuspensionState(existing, TournamentStatus.REGISTRATION_OPEN, false, null, {
      approved: true,
    });
    this.notifications.notifyUser(existing.host_id, {
      type: 'TOURNAMENT_APPROVED',
      title: isPrivateRoom(existing)
        ? 'Private Room approved'
        : 'Tournament approved & live!',
      message: isPrivateRoom(existing)
        ? `${existing.title} is ready as an invite-only Private Room.`
        : `${existing.title} is now live for player registrations.`,
      href: `/host/tournaments/${existing.id}`,
      tournamentId: existing.id,
    });
    if (!isPrivateRoom(existing)) {
      this.notifications.notifyRole('PLAYER', {
        type: 'TOURNAMENT_APPROVED',
        title: 'New tournament open!',
        message: `${existing.title} just opened for registration.`,
        href: `/tournaments/${existing.slug}`,
        tournamentId: existing.id,
      });
    }
    return res;
  }

  async payRoomPass(
    id: string,
    user: AuthUser,
    body?: {
      paymentMethod?: string;
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
    },
  ) {
    const existing = await this.findStrictById(id);
    assertHostOrAdmin(user, existing);
    if (!isPrivateRoom(existing)) {
      throw new BadRequestException(
        'Room Pass applies only to Private Room events.',
      );
    }
    const verified = verifyRazorpayPayment(body || {});
    if (!existing.room_pass_paid) {
      existing.room_pass_paid = true;
      existing.room_pass_payment_id = verified.paymentId;
      existing.room_pass_paid_at = new Date();
      await this.tournamentRepo.save(existing);
    }
    return {
      id: existing.id,
      commercial_mode: existing.commercial_mode,
      room_pass_paid: existing.room_pass_paid,
      room_pass_payment_id: existing.room_pass_payment_id,
      amount: (await this.pricing.hostPlanQuote({
        product: 'PRIVATE_ROOM_PASS',
        tournamentId: existing.id,
      })).payable,
      paymentMethod: body?.paymentMethod || 'UPI',
    };
  }

  async rejectById(id: string, reason?: string) {
    const existing = await this.findStrictById(id);
    const finalReason = reason?.trim() || 'REJECTED_BY_ADMIN';
    const res = await this.setSuspensionState(existing, TournamentStatus.CANCELLED, true, finalReason, {
      rejected: true,
      reason: finalReason,
    });
    this.notifications.notifyUser(existing.host_id, {
      type: 'TOURNAMENT_REJECTED',
      title: 'Tournament needs changes',
      message: `${existing.title}: ${finalReason}`,
      href: `/host/tournaments/${existing.id}`,
      tournamentId: existing.id,
    });
    return res;
  }

  async getHostPayouts(hostUserId: string, isAdmin = false) {
    const tourRepo = this.tournamentRepo;
    const paymentRepo = tourRepo.manager.getRepository(Payment);
    const payoutRepo = tourRepo.manager.getRepository(Payout);

    const tournaments = await tourRepo.find({
      where: isAdmin ? {} : { host_id: hostUserId },
      order: { created_at: 'DESC' },
    });
    const tourIds = tournaments.map((t) => t.id);

    const payments = tourIds.length
      ? await paymentRepo
          .createQueryBuilder('p')
          .innerJoinAndSelect('p.registration', 'r')
          .where('r.tournament_id IN (:...tids)', { tids: tourIds })
          .andWhere('p.status = :st', { st: PaymentStatus.SUCCESS })
          .getMany()
      : [];

    const payouts = tourIds.length
      ? await payoutRepo
          .createQueryBuilder('po')
          .leftJoinAndSelect('po.tournament', 't')
          .where('po.tournament_id IN (:...tids)', { tids: tourIds })
          .orderBy('po.created_at', 'DESC')
          .getMany()
      : [];

    const grossCollected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const platformFees = payments.reduce((s, p) => s + Number(p.platform_fee || 0), 0);
    const hostPayable = payments.reduce((s, p) => s + Number(p.host_share || 0), 0);
    const settledAmount = payouts
      .filter((po) => po.status === PayoutStatus.PROCESSED)
      .reduce((s, po) => s + Number(po.net_amount || 0), 0);

    const byTour = tournaments.map((t) => {
      const tPay = payments.filter((p) => p.registration?.tournament_id === t.id);
      const tSettled = payouts
        .filter((po) => po.tournament_id === t.id && po.status === PayoutStatus.PROCESSED)
        .reduce((s, po) => s + Number(po.net_amount || 0), 0);
      const tGross = tPay.reduce((s, p) => s + Number(p.amount || 0), 0);
      const tFee = tPay.reduce((s, p) => s + Number(p.platform_fee || 0), 0);
      const tShare = tPay.reduce((s, p) => s + Number(p.host_share || 0), 0);
      return {
        tournamentId: t.id,
        tournamentTitle: t.title,
        status: t.status,
        grossCollected: tGross,
        platformFees: tFee,
        netPayable: tShare,
        settledAmount: tSettled,
        escrowRemaining: Math.max(0, Number((tShare - tSettled).toFixed(2))),
      };
    });

    return {
      summary: {
        grossCollected,
        platformFees,
        netPayable: hostPayable,
        settledAmount,
        escrowRemaining: Math.max(0, Number((hostPayable - settledAmount).toFixed(2))),
      },
      byTournament: byTour,
      payouts: payouts.map((po) => ({
        id: po.id,
        tournamentTitle: po.tournament?.title || 'Tournament',
        grossAmount: Number(po.gross_amount || 0),
        platformFeeTotal: Number(po.platform_fee_total || 0),
        netAmount: Number(po.net_amount || 0),
        referenceId: po.reference_id,
        status: po.status,
        processedAt: po.processed_at,
        createdAt: po.created_at,
      })),
    };
  }

  private async findStrictById(id: string) {
    const existing = await this.tournamentRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException(`Tournament "${id}" not found`);
    return existing;
  }

  private async setSuspensionState<T extends Record<string, unknown>>(
    entity: Tournament,
    status: TournamentStatus,
    isSuspended: boolean,
    reason: string | null,
    extra: T,
  ) {
    entity.status = status;
    entity.is_suspended = isSuspended;
    entity.suspension_reason = reason;
    await this.tournamentRepo.save(entity);
    return { id: entity.id, status: entity.status, ...extra };
  }
}
