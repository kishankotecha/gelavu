import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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
  ) {}

  async listEntries(idOrSlug: string): Promise<MappedEntry[]> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return [];

    const rows = await this.registrationRepo.find({
      where: {
        tournament_id: tournament.id,
        status: Not(RegistrationStatus.CANCELLED),
      },
      relations: { player: true, category: true },
      order: { created_at: 'DESC' },
    });

    return rows.map((r) => this.mapRegistration(r));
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
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);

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
  ): Promise<MappedEntry> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }

    return runInTransaction(this.dataSource, async (manager) => {
      const player = await this.findOrCreatePlayerWith(
        manager,
        dto.name,
        dto.phone,
      );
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
        return this.mapRegistration(existing, dto);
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
          partner_name: dto.partnerName?.trim() || null,
          partner_phone: dto.partnerPhone?.trim() || null,
          status: toStatus,
          is_host_added: dto.sourceBadge !== 'PUBLIC',
          total_amount: feeNum,
        }),
      );

      if (toStatus !== RegistrationStatus.WAITLISTED) {
        category.filled_slots += 1;
        await categoryRepo.save(category);
      }

      saved.player = player;
      saved.category = category;
      return this.mapRegistration(saved, dto);
    });
  }

  /** Bulk import — one transaction for the whole batch (all-or-nothing). */
  async addBulkEntries(
    idOrSlug: string,
    items: CreateTournamentEntryDto[],
  ): Promise<MappedEntry[]> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }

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
  ): Promise<MappedEntry> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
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
  ): Promise<EntryDeleteResult> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }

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
  async resetEntries(idOrSlug: string): Promise<EntryResetResult> {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return { reset: true, count: 0 };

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

  private async addEntryInTx(
    manager: EntityManager,
    tournament: Tournament,
    dto: CreateTournamentEntryDto,
  ): Promise<MappedEntry> {
    const player = await this.findOrCreatePlayerWith(
      manager,
      dto.name,
      dto.phone,
    );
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
      return this.mapRegistration(existing, dto);
    }

    const isFull = category.filled_slots >= category.max_slots;
    const status = isFull ? RegistrationStatus.WAITLISTED : this.toDbStatus(dto.status);
    const feeNum = dto.feeAmount ?? Number(category.entry_fee ?? 1200);
    const saved = await registrationRepo.save(
      registrationRepo.create({
        tournament_id: tournament.id,
        category_id: category.id,
        player_id: player.id,
        partner_name: dto.partnerName?.trim() || null,
        partner_phone: dto.partnerPhone?.trim() || null,
        status,
        is_host_added: dto.sourceBadge !== 'PUBLIC',
        total_amount: feeNum,
      }),
    );

    if (status !== RegistrationStatus.WAITLISTED) {
      category.filled_slots += 1;
      await categoryRepo.save(category);
    }

    saved.player = player;
    saved.category = category;
    return this.mapRegistration(saved, dto);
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
  ): Promise<User> {
    const userRepo = repoOf(manager, User);
    const cleanPhone =
      rawPhone?.trim() ||
      `+91 98${Math.floor(10000000 + Math.random() * 89999999)}`;
    const existing = await userRepo.findOne({ where: { phone: cleanPhone } });
    if (existing) return existing;
    return userRepo.save(
      userRepo.create({
        name: name.trim(),
        phone: cleanPhone,
        roles: ['PLAYER'],
      }),
    );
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

    return {
      id: r.id,
      name: r.player?.name ?? hint?.name ?? 'Player',
      phone: r.player?.phone ?? hint?.phone ?? '',
      email: r.player?.email ?? undefined,
      category: r.category?.name ?? hint?.category ?? "Men's Doubles",
      partnerName: r.partner_name ?? undefined,
      skillLevel: hint?.skillLevel ?? 'Intermediate',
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
