import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Not, Repository } from 'typeorm';
import { repoOf, runInTransaction } from '../../common/database';
import {
  Registration,
  RegistrationStatus,
} from '../../database/entities/registration.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import {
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

      const feeNum = dto.feeAmount ?? Number(category.entry_fee ?? 1200);
      const saved = await registrationRepo.save(
        registrationRepo.create({
          tournament_id: tournament.id,
          category_id: category.id,
          player_id: player.id,
          partner_name: dto.partnerName?.trim() || null,
          partner_phone: dto.partnerPhone?.trim() || null,
          status: this.toDbStatus(dto.status),
          is_host_added: dto.sourceBadge !== 'PUBLIC',
          total_amount: feeNum,
        }),
      );

      if (category.filled_slots < category.max_slots) {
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

    const feeNum = dto.feeAmount ?? Number(category.entry_fee ?? 1200);
    const saved = await registrationRepo.save(
      registrationRepo.create({
        tournament_id: tournament.id,
        category_id: category.id,
        player_id: player.id,
        partner_name: dto.partnerName?.trim() || null,
        partner_phone: dto.partnerPhone?.trim() || null,
        status: this.toDbStatus(dto.status),
        is_host_added: dto.sourceBadge !== 'PUBLIC',
        total_amount: feeNum,
      }),
    );

    if (category.filled_slots < category.max_slots) {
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
