import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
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
  listQueryForMode,
} from './tournaments.helpers';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class TournamentsService {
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
  ) {}

  async list(mode: 'public' | 'archived' | 'admin' | 'host' = 'public') {
    const query = listQueryForMode(mode);
    return this.tournamentRepo.find({
      ...query,
      relations: { city: true, categories: true },
    });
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
    return found;
  }

  /**
   * Creates a tournament. City / sport ensure + tournament insert run
   * in one transaction so partial seed rows are never left behind.
   */
  async create(dto: CreateTournamentDto, hostUserId?: string) {
    const fallbackUser = hostUserId
      ? await this.userRepo.findOne({
          where: { id: hostUserId },
          relations: { host_profile: true },
        })
      : await this.userRepo.findOne({ where: {} });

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
      const slug = await buildUniqueSlug(this.tournamentRepo, dto.title);
      return {
        id: randomUUID(),
        slug,
        title: dto.title,
        series: dto.tier ?? null,
        venue_name: dto.venueName,
        address: dto.address,
        area: dto.area ?? null,
        latitude: dto.lat ?? 12.9716,
        longitude: dto.lng ?? 77.5946,
        starts_at: dto.startDate,
        ends_at: dto.endDate,
        prize_pool: dto.prizePool,
        prize_breakdown: dto.prizeBreakdown ?? null,
        status: TournamentStatus.DRAFT,
      };
    }

    return runInTransaction(this.dataSource, async (manager) => {
      const tournamentRepo = repoOf(manager, Tournament);
      const cityRepo = repoOf(manager, City);
      const sportRepo = repoOf(manager, Sport);

      const [slug, sport, city] = await Promise.all([
        buildUniqueSlug(tournamentRepo, dto.title),
        ensureDefaultSport(sportRepo),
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
        }),
      );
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

  async updateById(id: string, dto: UpdateTournamentDto) {
    const existing = await this.getByIdOrSlug(id);
    applyTournamentUpdates(existing, dto);
    return this.tournamentRepo.save(existing);
  }

  async softDeleteById(id: string) {
    const existing = await this.getByIdOrSlug(id);
    return this.setSuspensionState(existing, TournamentStatus.CANCELLED, true, 'SOFT_DELETED', {
      deleted: true,
    });
  }

  async restoreById(id: string) {
    const existing = await this.findStrictById(id);
    return this.setSuspensionState(existing, TournamentStatus.REGISTRATION_OPEN, false, null, {
      restored: true,
    });
  }

  async approveById(id: string) {
    const existing = await this.findStrictById(id);
    const res = await this.setSuspensionState(existing, TournamentStatus.REGISTRATION_OPEN, false, null, {
      approved: true,
    });
    this.notifications.notifyUser(existing.host_id, {
      type: 'TOURNAMENT_APPROVED',
      title: 'Tournament approved & live!',
      message: `${existing.title} is now live for player registrations.`,
      href: `/host/tournaments/${existing.id}`,
      tournamentId: existing.id,
    });
    this.notifications.notifyRole('PLAYER', {
      type: 'TOURNAMENT_APPROVED',
      title: 'New tournament open!',
      message: `${existing.title} just opened for registration.`,
      href: `/tournaments/${existing.slug}`,
      tournamentId: existing.id,
    });
    return res;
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

  async getHostPayouts(hostUserId?: string) {
    const tourRepo = this.tournamentRepo;
    const paymentRepo = tourRepo.manager.getRepository(Payment);
    const payoutRepo = tourRepo.manager.getRepository(Payout);

    const tournaments = await tourRepo.find({
      where: hostUserId ? { host_id: hostUserId } : {},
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
