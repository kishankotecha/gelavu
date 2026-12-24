import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { User as AuthUser } from '../../database/entities/user.entity';
import { TournamentStatus } from '../../database/entities/tournament.entity';
import { Payment, PaymentShare, PaymentStatus } from '../../database/entities/payment.entity';
import { PricingService } from '../pricing/pricing.service';
import { assertHostOrAdmin } from './access.helper';
import { isPrivateRoom } from './commercial.helper';
import { verifyRazorpayPayment } from '../../common/razorpay-verify';
import { PlayerRegisterDto } from './dto/player-register.dto';
import { WalletTransaction, WalletTxType } from '../../database/entities/wallet-transaction.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationsService } from '../notifications/notifications.service';
import { DataSource, EntityManager, Not, Repository } from 'typeorm';
import { repoOf, runInTransaction } from '../../common/database';
import {
  Registration,
  RegistrationStatus,
} from '../../database/entities/registration.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import {
  FeeUnit,
  PartnerMode,
  TournamentCategory,
} from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import {
  PlayerProfile,
  PlayingLevel,
} from '../../database/entities/player-profile.entity';
import { snapshotFromProfile } from '../ratings/skill-rating.helpers';
import {
  CreateTournamentEntryDto,
  UpdateTournamentEntryDto,
} from './dto/entries.dto';
import type {
  EntryDeleteResult,
  EntryResetResult,
  EntrySourceBadge,
  EntryStatus,
  MappedEntry,
} from './entries.types';
import { UUID_RE } from './tournaments.helpers';
import { assertHostCanAddPlayers } from './commercial.helper';

export type { MappedEntry } from './entries.types';

@Injectable()
export class TournamentEntriesService {
  constructor(
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(TournamentCategory)
    private readonly categoryRepo: Repository<TournamentCategory>,
    @InjectRepository(Registration)
    private readonly registrationRepo: Repository<Registration>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    private readonly pricing: PricingService,
  ) {}

  async listEntries(idOrSlug: string, user: AuthUser): Promise<MappedEntry[]> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return [];
    assertHostOrAdmin(user, tournament);

    const rows = await this.registrationRepo.find({
      where: {
        tournament_id: tournament.id,
        status: Not(RegistrationStatus.CANCELLED),
      },
      relations: {
        player: { player_profile: true },
        partner: { player_profile: true },
        category: true,
      },
      order: { created_at: 'DESC' },
    });

    for (const row of rows) {
      await this.attachKnownPartner(row);
    }

    return rows.map((r) => this.mapRegistration(r));
  }

  async listPublicRoster(idOrSlug: string) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return [];
    const rows = await this.registrationRepo.find({
      where: {
        tournament_id: tournament.id,
        status: RegistrationStatus.CONFIRMED,
      },
      relations: { player: true, partner: true, category: true },
      order: { created_at: 'ASC' },
      take: 200,
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.player?.name || 'Player',
      partnerName: row.partner?.name || row.partner_name || null,
      category: row.category?.name || 'Open',
    }));
  }

  async getSlotSummary(idOrSlug: string) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return { categories: [], slotRequests: [] };

    const [categories, regs] = await Promise.all([
      this.categoryRepo.find({
        where: { tournament_id: tournament.id },
        order: { name: 'ASC' },
      }),
      this.registrationRepo.find({
        where: {
          tournament_id: tournament.id,
          status: Not(RegistrationStatus.CANCELLED),
        },
      }),
    ]);

    const summary = categories.map((cat) => {
      const catRegs = regs.filter((r) => r.category_id === cat.id);
      const activeRegs = catRegs.filter((r) => r.status !== RegistrationStatus.WAITLISTED);
      const waitlistRegs = catRegs.filter((r) => r.status === RegistrationStatus.WAITLISTED);
      const isTeams =
        cat.category_type?.toUpperCase().includes('DOUBLES') ||
        cat.fee_unit === FeeUnit.PER_TEAM;
      const playersCount = activeRegs.reduce(
        (sum, r) => sum + (isTeams && r.partner_name ? 2 : 1),
        0,
      );
      const filledSlots = Math.max(cat.filled_slots, activeRegs.length);
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        categoryType: cat.category_type,
        slotUnit: isTeams ? ('TEAM' as const) : ('PLAYER' as const),
        maxSlots: cat.max_slots,
        filledSlots,
        remainingSlots: Math.max(0, cat.max_slots - filledSlots),
        waitlistCount: waitlistRegs.length,
        playersCount,
      };
    });

    const slotRequests = Array.isArray(tournament.prize_breakdown?.slotRequests)
      ? tournament.prize_breakdown.slotRequests
      : [];

    return { categories: summary, slotRequests };
  }

  async requestSlotExpansion(
    idOrSlug: string,
    body: { categoryId: string; requestedMaxSlots: number; reason: string },
    user: AuthUser,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);

    const category = await this.categoryRepo.findOne({
      where: { id: body.categoryId, tournament_id: tournament.id },
    });
    if (!category) throw new NotFoundException('Division not found');

    const requestedMax = Math.round(Number(body.requestedMaxSlots));
    if (!Number.isFinite(requestedMax) || requestedMax <= category.max_slots) {
      throw new BadRequestException(
        `Requested max slots must be greater than current limit (${category.max_slots}).`,
      );
    }

    const isTeams =
      category.category_type?.toUpperCase().includes('DOUBLES') ||
      category.fee_unit === FeeUnit.PER_TEAM;

    const existingList = Array.isArray(tournament.prize_breakdown?.slotRequests)
      ? [...tournament.prize_breakdown.slotRequests]
      : [];

    const reqItem = {
      id: `sr-${Date.now().toString(36)}`,
      categoryId: category.id,
      categoryName: category.name,
      slotUnit: isTeams ? 'TEAM' : 'PLAYER',
      currentMaxSlots: category.max_slots,
      requestedMaxSlots: requestedMax,
      reason: (body.reason || '').trim() || 'High player demand — requesting extra capacity',
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
    };

    tournament.prize_breakdown = {
      ...(tournament.prize_breakdown || {}),
      slotRequests: [reqItem, ...existingList],
    };
    await this.tournamentRepo.save(tournament);

    this.notifications.notifyRole('ADMIN', {
      type: 'SLOT_EXPANSION_REQUESTED',
      title: 'Host Slot Expansion Request',
      message: `"${tournament.title}" · ${category.name} requested ${category.max_slots} → ${requestedMax} slots.`,
      href: '/boss/tournaments',
      tournamentId: tournament.id,
    });

    return { requested: true, request: reqItem };
  }

  /**
   * Adds one entry. Player + category + registration + slot bump are atomic.
   */
  async addEntry(
    idOrSlug: string,
    dto: CreateTournamentEntryDto,
    user: AuthUser,
  ): Promise<MappedEntry> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);
    assertHostCanAddPlayers(tournament);

    return runInTransaction(this.dataSource, async (manager) => {
      const player = await this.findOrCreatePlayerWith(
        manager,
        dto.name,
        dto.phone,
        dto.skillLevel,
      );
      const partner = await this.resolvePartnerWith(manager, dto, player.id);
      const category = await this.findOrCreateCategoryWith(
        manager,
        tournament.id,
        dto.category,
        dto.feeAmount,
      );

      const registrationRepo = repoOf(manager, Registration);
      const categoryRepo = repoOf(manager, TournamentCategory);

      const existing = await registrationRepo.findOne({
        where: {
          category_id: category.id,
          player_id: player.id,
          status: Not(RegistrationStatus.CANCELLED),
        },
        relations: { player: true, category: true },
      });
      if (existing) {
        if (!existing.partner_id && partner) {
          existing.partner_id = partner.id;
          existing.partner_name = partner.name;
          await registrationRepo.save(existing);
        }
        return this.reloadMappedEntry(manager, existing.id, dto);
      }

      const toStatus = this.toDbStatus(dto.status);
      const isTeams =
        category.category_type?.toUpperCase().includes('DOUBLES') ||
        category.fee_unit === 'PER_TEAM';
      if (toStatus !== RegistrationStatus.WAITLISTED && category.filled_slots >= category.max_slots) {
        const unitLabel = isTeams ? 'teams' : 'players';
        throw new BadRequestException(
          `Slot limit reached (${category.filled_slots}/${category.max_slots} ${unitLabel}) in ${category.name}. Add as Waitlist or request Boss slot expansion.`,
        );
      }

      const feeNum = dto.feeAmount ?? Number(category.entry_fee ?? 1200);
      const saved = await registrationRepo.save(
        registrationRepo.create({
          tournament_id: tournament.id,
          category_id: category.id,
          player_id: player.id,
          partner_id: partner?.id ?? null,
          partner_name: dto.partnerName?.trim() || partner?.name || null,
          partner_phone: dto.partnerPhone?.trim() || partner?.phone || null,
          status: toStatus,
          is_host_added: dto.sourceBadge !== 'PUBLIC',
          total_amount: feeNum,
        }),
      );

      if (toStatus !== RegistrationStatus.WAITLISTED) {
        category.filled_slots += 1;
        await categoryRepo.save(category);
      }

      return this.reloadMappedEntry(manager, saved.id, dto);
    });
  }

  /** Bulk import — one transaction for the whole batch (all-or-nothing). */
  async addBulkEntries(
    idOrSlug: string,
    items: CreateTournamentEntryDto[],
    user: AuthUser,
  ): Promise<MappedEntry[]> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);
    assertHostCanAddPlayers(tournament);

    return runInTransaction(this.dataSource, async (manager) => {
      const results: MappedEntry[] = [];
      for (const item of items) {
        if (!item.name?.trim()) continue;
        results.push(await this.addEntryInTx(manager, tournament, item));
      }
      return results;
    });
  }

  async updateEntry(
    idOrSlug: string,
    entryId: string,
    dto: UpdateTournamentEntryDto,
    user: AuthUser,
  ): Promise<MappedEntry> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);
    const existing = await this.registrationRepo.findOne({
      where: { id: entryId, tournament_id: tournament.id },
      relations: { player: true, category: true },
    });
    if (!existing) {
      throw new NotFoundException(`Entry "${entryId}" not found`);
    }

    if (dto.status !== undefined) existing.status = this.toDbStatus(dto.status);
    if (dto.partnerName !== undefined) {
      existing.partner_name = dto.partnerName.trim() || null;
    }
    const saved = await this.registrationRepo.save(existing);
    return this.mapRegistration(saved);
  }

  /** Cancel registration + decrement filled_slots atomically. */
  async removeEntry(
    idOrSlug: string,
    entryId: string,
    user: AuthUser,
  ): Promise<EntryDeleteResult> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);

    return runInTransaction(this.dataSource, async (manager) => {
      const registrationRepo = repoOf(manager, Registration);
      const categoryRepo = repoOf(manager, TournamentCategory);

      const existing = await registrationRepo.findOne({
        where: { id: entryId, tournament_id: tournament.id },
        relations: { category: true },
      });
      if (!existing) {
        throw new NotFoundException(`Entry "${entryId}" not found`);
      }

      existing.status = RegistrationStatus.CANCELLED;
      await registrationRepo.save(existing);

      if (existing.category && existing.category.filled_slots > 0) {
        existing.category.filled_slots -= 1;
        await categoryRepo.save(existing.category);
      }

      return { id: existing.id, deleted: true as const };
    });
  }

  /** Cancel all open entries and zero slot counters atomically. */
  async resetEntries(idOrSlug: string, user: AuthUser): Promise<EntryResetResult> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return { reset: true, count: 0 };
    assertHostOrAdmin(user, tournament);

    return runInTransaction(this.dataSource, async (manager) => {
      const registrationRepo = repoOf(manager, Registration);
      const categoryRepo = repoOf(manager, TournamentCategory);

      await registrationRepo.update(
        {
          tournament_id: tournament.id,
          status: Not(RegistrationStatus.CANCELLED),
        },
        { status: RegistrationStatus.CANCELLED },
      );
      await categoryRepo.update(
        { tournament_id: tournament.id },
        { filled_slots: 0 },
      );
      return { reset: true as const, tournamentId: tournament.id };
    });
  }

  async registerPaidPlayer(idOrSlug: string, user: AuthUser, dto: PlayerRegisterDto) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    if (isPrivateRoom(tournament)) {
      throw new BadRequestException(
        'This is a Private Room. The host adds players after buying the Room Pass.',
      );
    }
    if (
      tournament.status !== TournamentStatus.REGISTRATION_OPEN &&
      tournament.status !== TournamentStatus.UPCOMING &&
      tournament.status !== TournamentStatus.LIVE
    ) {
      throw new BadRequestException('Registration is closed for this tournament.');
    }

    const quote = await this.pricing.quote({
      tournamentId: tournament.id,
      category: dto.category,
      playerUserId: user.id,
      playerEmail: user.email,
    });
    if (quote.lockedPaidAmount != null) {
      const existing = await this.registrationRepo.findOne({
        where: {
          tournament_id: tournament.id,
          player_id: user.id,
          status: RegistrationStatus.CONFIRMED,
        },
        relations: { category: true, player: true },
      });
      return {
        registered: true,
        alreadyRegistered: true,
        registrationId: existing?.id ?? null,
        quotedTotal: quote.lockedPaidAmount,
      };
    }

    let gateway = 'RAZORPAY';
    let orderId = '';
    let paymentId: string | null = null;
    let signature: string | null = dto.razorpaySignature?.trim() || null;

    if (quote.total <= 0) {
      gateway = 'COMP';
      orderId = `COMP-${tournament.id}-${user.id}`;
      paymentId = orderId;
    } else if (dto.paymentMethod === 'RAZORPAY') {
      const verified = verifyRazorpayPayment(dto);
      gateway = 'RAZORPAY';
      orderId = verified.orderId;
      paymentId = verified.paymentId;
    } else {
      if (!dto.walletTransactionId?.trim()) {
        throw new BadRequestException('Wallet payment is missing a transaction reference.');
      }
      const walletTx = await this.dataSource.getRepository(WalletTransaction).findOne({
        where: {
          id: dto.walletTransactionId,
          user_id: user.id,
          type: WalletTxType.ENTRY_DEBIT,
        },
      });
      if (!walletTx || Number(walletTx.amount) + 0.001 < quote.total) {
        throw new BadRequestException('Wallet payment could not be matched to this entry.');
      }
      gateway = 'WALLET';
      orderId = walletTx.reference_id || walletTx.id;
      paymentId = walletTx.id;
    }

    const saved = await runInTransaction(this.dataSource, async (manager) => {
      const categoryRepo = repoOf(manager, TournamentCategory);
      const registrationRepo = repoOf(manager, Registration);
      const paymentRepo = repoOf(manager, Payment);

      const category =
        (await categoryRepo.findOne({
          where: { tournament_id: tournament.id, name: dto.category },
        })) ||
        (await categoryRepo
          .createQueryBuilder('c')
          .where('c.tournament_id = :tid', { tid: tournament.id })
          .andWhere('LOWER(c.name) LIKE :name', { name: `%${dto.category.toLowerCase()}%` })
          .getOne());
      if (!category) throw new NotFoundException('Category not found for this tournament.');

      const existing = await registrationRepo.findOne({
        where: {
          category_id: category.id,
          player_id: user.id,
          status: Not(RegistrationStatus.CANCELLED),
        },
      });
      if (existing?.status === RegistrationStatus.CONFIRMED) {
        return existing;
      }

      const waitlist = category.filled_slots >= category.max_slots;
      const registration = existing
        ? existing
        : registrationRepo.create({
            tournament_id: tournament.id,
            category_id: category.id,
            player_id: user.id,
            partner_name: dto.partnerName?.trim() || null,
            partner_phone: dto.partnerPhone?.trim() || null,
            is_host_added: false,
            total_amount: quote.total,
          });
      registration.status = waitlist ? RegistrationStatus.WAITLISTED : RegistrationStatus.CONFIRMED;
      registration.total_amount = quote.total;
      registration.partner_name = dto.partnerName?.trim() || registration.partner_name;
      registration.partner_phone = dto.partnerPhone?.trim() || registration.partner_phone;
      const stored = await registrationRepo.save(registration);

      if (!waitlist && !existing) {
        category.filled_slots += 1;
        await categoryRepo.save(category);
      }

      const alreadyPaid = await paymentRepo.findOne({
        where: { gateway, order_id: orderId },
      });
      if (!alreadyPaid) {
        await paymentRepo.save(
          paymentRepo.create({
            registration_id: stored.id,
            payer_user_id: user.id,
            gateway,
            order_id: orderId,
            payment_id: paymentId,
            signature,
            payment_share: PaymentShare.FULL,
            amount: quote.total,
            platform_fee: quote.platformFee,
            host_share: quote.hostShare,
            status: PaymentStatus.SUCCESS,
          }),
        );
      }

      return stored;
    });

    this.notifications.notifyUser(user.id, {
      type: 'TOURNAMENT_APPROVED',
      title: saved.status === RegistrationStatus.WAITLISTED ? 'You are on the waitlist' : 'Entry confirmed',
      message:
        saved.status === RegistrationStatus.WAITLISTED
          ? `${tournament.title} is full. Your payment is held and you are on the waitlist.`
          : `${tournament.title}: your entry is confirmed.`,
      href: '/my-games',
      tournamentId: tournament.id,
    });

    return {
      registered: true,
      alreadyRegistered: false,
      registrationId: saved.id,
      status: saved.status,
      quotedTotal: quote.total,
    };
  }

  private async addEntryInTx(
    manager: EntityManager,
    tournament: Tournament,
    dto: CreateTournamentEntryDto,
  ): Promise<MappedEntry> {
    const player = await this.findOrCreatePlayerWith(
      manager,
      dto.name,
      dto.phone,
      dto.skillLevel,
    );
    const partner = await this.resolvePartnerWith(manager, dto, player.id);
    const category = await this.findOrCreateCategoryWith(
      manager,
      tournament.id,
      dto.category,
      dto.feeAmount,
    );

    const registrationRepo = repoOf(manager, Registration);
    const categoryRepo = repoOf(manager, TournamentCategory);

    const existing = await registrationRepo.findOne({
      where: {
        category_id: category.id,
        player_id: player.id,
        status: Not(RegistrationStatus.CANCELLED),
      },
      relations: { player: true, category: true },
    });
    if (existing) {
      if (!existing.partner_id && partner) {
        existing.partner_id = partner.id;
        existing.partner_name = partner.name;
        await registrationRepo.save(existing);
      }
      return this.reloadMappedEntry(manager, existing.id, dto);
    }

    const isFull = category.filled_slots >= category.max_slots;
    const status = isFull ? RegistrationStatus.WAITLISTED : this.toDbStatus(dto.status);
    const feeNum = dto.feeAmount ?? Number(category.entry_fee ?? 1200);
    const saved = await registrationRepo.save(
      registrationRepo.create({
        tournament_id: tournament.id,
        category_id: category.id,
        player_id: player.id,
        partner_id: partner?.id ?? null,
        partner_name: dto.partnerName?.trim() || partner?.name || null,
        partner_phone: dto.partnerPhone?.trim() || partner?.phone || null,
        status,
        is_host_added: dto.sourceBadge !== 'PUBLIC',
        total_amount: feeNum,
      }),
    );

    if (status !== RegistrationStatus.WAITLISTED) {
      category.filled_slots += 1;
      await categoryRepo.save(category);
    }

    return this.reloadMappedEntry(manager, saved.id, dto);
  }

  private async resolveTournament(idOrSlug: string) {
    if (UUID_RE.test(idOrSlug)) {
      return this.tournamentRepo.findOne({ where: { id: idOrSlug } });
    }
    const bySlug = await this.tournamentRepo.findOne({
      where: { slug: idOrSlug },
    });
    if (bySlug) return bySlug;
    if (idOrSlug === 'tour-1') {
      return this.tournamentRepo.findOne({
        where: {},
        order: { created_at: 'DESC' },
      });
    }
    return null;
  }

  private async findOrCreatePlayerWith(
    manager: EntityManager,
    name: string,
    rawPhone?: string,
    skillHint?: string,
  ): Promise<User> {
    const userRepo = repoOf(manager, User);
    const cleanPhone =
      rawPhone?.trim() ||
      `+91 98${Math.floor(10000000 + Math.random() * 89999999)}`;
    const existing = await userRepo.findOne({
      where: { phone: cleanPhone },
      relations: { player_profile: true },
    });
    if (existing) {
      await this.ensurePlayerProfile(manager, existing, skillHint);
      return existing;
    }
    const created = await userRepo.save(
      userRepo.create({
        name: name.trim(),
        phone: cleanPhone,
        roles: ['PLAYER'],
      }),
    );
    await this.ensurePlayerProfile(manager, created, skillHint);
    return created;
  }

  private async ensurePlayerProfile(
    manager: EntityManager,
    user: User,
    skillHint?: string,
  ) {
    const profileRepo = repoOf(manager, PlayerProfile);
    let profile =
      user.player_profile ??
      (await profileRepo.findOne({ where: { user_id: user.id } }));
    if (!profile) {
      profile = await profileRepo.save(
        profileRepo.create({
          user_id: user.id,
          playing_level: this.playingLevelFromHint(skillHint),
        }),
      );
    }
    user.player_profile = profile;
  }

  private playingLevelFromHint(skillHint?: string): PlayingLevel {
    const key = String(skillHint || '')
      .trim()
      .toUpperCase();
    if (key === 'AMATEUR') return PlayingLevel.AMATEUR;
    if (key === 'INTERMEDIATE') return PlayingLevel.INTERMEDIATE;
    if (key === 'ADVANCED') return PlayingLevel.ADVANCED;
    if (key === 'PRO' || key === 'PROFESSIONAL') return PlayingLevel.PRO;
    return PlayingLevel.BEGINNER;
  }

  private async resolvePartnerWith(
    manager: EntityManager,
    dto: CreateTournamentEntryDto,
    playerId: string,
  ): Promise<User | null> {
    const partnerName = dto.partnerName?.trim();
    const partnerPhone = dto.partnerPhone?.trim();
    if (!partnerName && !partnerPhone) return null;

    const userRepo = repoOf(manager, User);
    let partner: User | null = null;
    if (partnerPhone) {
      partner = await this.findOrCreatePlayerWith(
        manager,
        partnerName || 'Partner',
        partnerPhone,
      );
    } else if (partnerName) {
      const matches = await userRepo.find({
        where: { name: partnerName },
        relations: { player_profile: true },
        take: 2,
      });
      if (matches.length === 1) partner = matches[0];
    }

    if (!partner || partner.id === playerId) return null;
    await this.ensurePlayerProfile(manager, partner);
    return partner;
  }

  private async attachKnownPartner(row: Registration) {
    if (row.partner_id) return;
    let partner: User | null = null;
    if (row.partner_phone?.trim()) {
      partner = await this.userRepo.findOne({
        where: { phone: row.partner_phone.trim() },
        relations: { player_profile: true },
      });
    }
    if (!partner && row.partner_name?.trim()) {
      const matches = await this.userRepo.find({
        where: { name: row.partner_name.trim() },
        relations: { player_profile: true },
        take: 2,
      });
      if (matches.length === 1) partner = matches[0];
    }
    if (!partner || partner.id === row.player_id) return;
    row.partner_id = partner.id;
    row.partner = partner;
    await this.registrationRepo.save(row);
  }

  private async reloadMappedEntry(
    manager: EntityManager,
    registrationId: string,
    dto: CreateTournamentEntryDto,
  ) {
    const registrationRepo = repoOf(manager, Registration);
    const full = await registrationRepo.findOne({
      where: { id: registrationId },
      relations: {
        player: { player_profile: true },
        partner: { player_profile: true },
        category: true,
      },
    });
    return this.mapRegistration(full as Registration, dto);
  }

  private async findOrCreateCategoryWith(
    manager: EntityManager,
    tournamentId: string,
    rawName: string,
    feeAmount?: number,
  ): Promise<TournamentCategory> {
    const categoryRepo = repoOf(manager, TournamentCategory);
    const name = rawName.trim() || "Men's Doubles";
    const found = await categoryRepo.findOne({
      where: { tournament_id: tournamentId, name },
    });
    if (found) return found;
    const isDoubles = name.toLowerCase().includes('doubles');
    return categoryRepo.save(
      categoryRepo.create({
        tournament_id: tournamentId,
        name,
        category_type: isDoubles ? 'DOUBLES' : 'SINGLES',
        partner_mode: isDoubles ? PartnerMode.BYOP : PartnerMode.NONE,
        entry_fee: feeAmount ?? (isDoubles ? 1200 : 699),
        max_slots: 64,
        filled_slots: 0,
      }),
    );
  }

  private toDbStatus(
    s?: EntryStatus,
  ): RegistrationStatus {
    if (s === 'PENDING_PAYMENT') return RegistrationStatus.PENDING;
    if (s === 'WAITLIST') return RegistrationStatus.WAITLISTED;
    return RegistrationStatus.CONFIRMED;
  }

  private mapRegistration(
    r: Registration,
    hint?: CreateTournamentEntryDto,
  ): MappedEntry {
    const status: EntryStatus =
      r.status === RegistrationStatus.WAITLISTED
        ? 'WAITLIST'
        : r.status === RegistrationStatus.PENDING ||
            r.status === RegistrationStatus.PARTIALLY_PAID ||
            r.status === RegistrationStatus.AWAITING_PARTNER
          ? 'PENDING_PAYMENT'
          : 'CONFIRMED';

    const sourceBadge: EntrySourceBadge =
      hint?.sourceBadge ?? (r.is_host_added ? 'HOST_MANUAL' : 'PUBLIC');
    const snap = snapshotFromProfile(r.player?.player_profile);
    const partnerSnap = r.partner
      ? snapshotFromProfile(r.partner.player_profile)
      : null;

    return {
      id: r.id,
      name: r.player?.name ?? hint?.name ?? 'Player',
      phone: r.player?.phone ?? hint?.phone ?? '',
      email: r.player?.email ?? undefined,
      category: r.category?.name ?? hint?.category ?? "Men's Doubles",
      partnerName: r.partner?.name ?? r.partner_name ?? undefined,
      playerId: r.player_id,
      partnerId: r.partner_id ?? undefined,
      skillLevel: snap.label,
      hostSkillAvg: snap.hostAvg,
      hostSkillCount: snap.hostCount,
      partnerSkillAvg: snap.partnerAvg,
      partnerSkillLevel: partnerSnap?.label,
      partnerHostSkillAvg: partnerSnap?.hostAvg ?? null,
      partnerHostSkillCount: partnerSnap?.hostCount ?? 0,
      partnerGenuineSkillScore: partnerSnap?.score ?? null,
      partnerGenuineSkillSource: partnerSnap?.source,
      genuineSkillScore: snap.score,
      genuineSkillSource: snap.source,
      badges:
        sourceBadge === 'EXCEL_IMPORT'
          ? ['Bulk Import']
          : sourceBadge === 'AI_OCR'
            ? ['AI Scanned']
            : r.is_host_added
              ? ['Direct Host Pass']
              : ['Verified Player'],
      status,
      fee: `₹${Number(r.total_amount ?? 1200).toLocaleString('en-IN')}`,
      method: hint?.method ?? (r.is_host_added ? 'Cash (Manual)' : 'Online UPI'),
      sourceBadge,
    };
  }
}
