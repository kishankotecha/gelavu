import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { DataSource, EntityManager, IsNull, Repository } from 'typeorm';
import { repoOf, runInTransaction } from '../../common/database';
import { Court } from '../../database/entities/court.entity';
import { CourtAccessToken } from '../../database/entities/court-access-token.entity';
import { Fixture } from '../../database/entities/fixture.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import { User } from '../../database/entities/user.entity';
import { Registration, RegistrationStatus } from '../../database/entities/registration.entity';
import { GeneratedMatch } from './tournament-fixtures.helpers';
import { UUID_RE } from './tournaments.helpers';
import { assertHostOrAdmin, isHostOrAdmin } from './access.helper';

@Injectable()
export class TournamentCourtsService {
  constructor(
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(Court)
    private readonly courtRepo: Repository<Court>,
    @InjectRepository(CourtAccessToken)
    private readonly tokenRepo: Repository<CourtAccessToken>,
    @InjectRepository(Fixture)
    private readonly fixtureRepo: Repository<Fixture>,
    private readonly dataSource: DataSource,
  ) {}

  async listCourts(idOrSlug: string, user?: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return { tournamentTitle: 'Tournament', courts: [] };
    const hostView = Boolean(user && isHostOrAdmin(user, tournament));

    let courts = await this.courtRepo.find({
      where: { tournament_id: tournament.id, is_active: true },
      order: { court_number: 'ASC' },
    });

    // Auto-provision Courts 1-4 on first visit if none exist yet
    if (courts.length === 0) {
      courts = await runInTransaction(this.dataSource, async (manager) => {
        const courtRepo = repoOf(manager, Court);
        const created: Court[] = [];
        for (let i = 1; i <= 4; i++) {
          const c = await courtRepo.save(
            courtRepo.create({
              tournament_id: tournament.id,
              court_number: `Court ${i}`,
              surface_type: 'BWF Synthetic',
              status: 'IDLE',
            }),
          );
          await this.issueFreshTokenWith(manager, c.id);
          created.push(c);
        }
        return created;
      });
    }

    const fixtures = await this.fixtureRepo
      .createQueryBuilder('f')
      .innerJoin('f.category', 'c')
      .where('c.tournament_id = :tid', { tid: tournament.id })
      .getMany();

    const allMatches: Array<GeneratedMatch & { categoryName?: string }> = [];
    for (const f of fixtures) {
      const list: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      for (const m of list) allMatches.push(m);
    }

    const enriched = await Promise.all(
      courts.map(async (court) => {
        let token = await this.tokenRepo.findOne({
          where: { court_id: court.id },
          order: { created_at: 'DESC' },
        });
        if (!token) token = await this.issueFreshToken(court.id);

        const courtMatches = allMatches.filter(
          (m) => m.court?.toLowerCase() === court.court_number.toLowerCase(),
        );
        const liveMatch = courtMatches.find((m) => m.status === 'LIVE');
        const isRevoked = Boolean(token.revoked_at);
        const isExpired = token.expires_at.getTime() < Date.now();

        return {
          id: court.id,
          courtNumber: court.court_number,
          surfaceType: court.surface_type,
          status: isRevoked
            ? 'REVOKED'
            : isExpired
            ? 'EXPIRED'
            : liveMatch
            ? 'MATCH_LIVE'
            : token.last_active_at
            ? 'SCORER_ACTIVE'
            : 'READY',
          matchCount: courtMatches.length,
          liveMatch: liveMatch
            ? { id: liveMatch.id, team1: liveMatch.team1, team2: liveMatch.team2, score: liveMatch.score }
            : null,
          shortCode: hostView ? token.short_code : null,
          tokenHash: hostView ? token.token_hash : null,
          expiresAt: token.expires_at.toISOString(),
          revokedAt: token.revoked_at ? token.revoked_at.toISOString() : null,
        };
      }),
    );

    const fixturesWithCategory = await this.fixtureRepo
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.category', 'c')
      .where('c.tournament_id = :tid', { tid: tournament.id })
      .getMany();

    const queueMatches = fixturesWithCategory.flatMap((f) => {
      const list = Array.isArray(f.bracket_data?.matches) ? f.bracket_data.matches : [];
      return list.map((m) => ({ ...m, category: f.category.name }));
    });

    return {
      tournamentId: tournament.id,
      tournamentTitle: tournament.title,
      courts: enriched,
      matches: queueMatches,
    };
  }

  async syncCourtSchedule(
    idOrSlug: string,
    courtCount: number,
    consolidate = false,
    user?: User,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);
    const count = Math.max(1, Math.min(20, Math.floor(courtCount || 4)));

    const fixtures = await this.fixtureRepo
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.category', 'c')
      .where('c.tournament_id = :tid', { tid: tournament.id })
      .getMany();

    const remainingCount = fixtures.reduce((acc, f) => {
      const list = Array.isArray(f.bracket_data?.matches) ? f.bracket_data.matches : [];
      return acc + list.filter((m) => m.status !== 'COMPLETED').length;
    }, 0);

    const activeTarget =
      consolidate && remainingCount > 0
        ? Math.max(1, Math.min(count, remainingCount))
        : count;

    await runInTransaction(this.dataSource, async (manager) => {
      const cRepo = repoOf(manager, Court);
      const tRepo = repoOf(manager, CourtAccessToken);
      const fRepo = repoOf(manager, Fixture);

      for (let i = 1; i <= count; i++) {
        const label = `Court ${i}`;
        let court = await cRepo.findOne({
          where: { tournament_id: tournament.id, court_number: label },
        });
        if (!court) {
          court = await cRepo.save(
            cRepo.create({
              tournament_id: tournament.id,
              court_number: label,
              surface_type: 'BWF Synthetic',
              status: 'IDLE',
            }),
          );
        }
        if (i <= activeTarget) {
          const activeTok = await tRepo.findOne({
            where: { court_id: court.id, revoked_at: IsNull() },
            order: { created_at: 'DESC' },
          });
          if (!activeTok || activeTok.expires_at.getTime() < Date.now()) {
            await this.issueFreshTokenWith(manager, court.id);
          }
        } else {
          await tRepo.update(
            { court_id: court.id, revoked_at: IsNull() },
            { revoked_at: new Date() },
          );
        }
      }

      let cursor = 0;
      for (const f of fixtures) {
        const list = Array.isArray(f.bracket_data?.matches) ? f.bracket_data.matches : [];
        const updated = list.map((m) => {
          if (m.status !== 'UPCOMING') return m;
          const assignedCourt = `Court ${(cursor % activeTarget) + 1}`;
          cursor++;
          return { ...m, court: assignedCourt };
        });
        f.bracket_data = { ...f.bracket_data, matches: updated };
        await fRepo.save(f);
      }
    });

    const latest = await this.listCourts(idOrSlug);
    return {
      ...latest,
      requestedCourts: count,
      activeCourts: activeTarget,
      consolidated: consolidate && activeTarget < count,
    };
  }

  async assignMatchCourt(
    idOrSlug: string,
    dto: { category: string; matchId: string; court: string },
    user?: User,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);

    const fixtures = await this.fixtureRepo
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.category', 'c')
      .where('c.tournament_id = :tid', { tid: tournament.id })
      .getMany();

    const target = fixtures.find(
      (f) => f.category?.name.toLowerCase() === dto.category.trim().toLowerCase(),
    ) || fixtures[0];
    if (!target) throw new NotFoundException('Fixture not found');

    const list = Array.isArray(target.bracket_data?.matches) ? target.bracket_data.matches : [];
    const updated = list.map((m) =>
      m.id === dto.matchId ? { ...m, court: dto.court.trim() } : m,
    );
    target.bracket_data = { ...target.bracket_data, matches: updated };
    await this.fixtureRepo.save(target);
    return { updated: true, matchId: dto.matchId, court: dto.court.trim() };
  }

  async addCourt(
    idOrSlug: string,
    courtNumber: string,
    surfaceType = 'BWF Synthetic',
    user?: User,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);
    const cleanName = courtNumber.trim();
    if (!cleanName) throw new BadRequestException('Court name is required.');

    const existing = await this.courtRepo.findOne({
      where: { tournament_id: tournament.id, court_number: cleanName },
    });
    if (existing) {
      throw new BadRequestException(
        `"${cleanName}" already exists in this tournament.`,
      );
    }

    return runInTransaction(this.dataSource, async (manager) => {
      const courtRepo = repoOf(manager, Court);
      const court = await courtRepo.save(
        courtRepo.create({
          tournament_id: tournament.id,
          court_number: cleanName,
          surface_type: surfaceType.trim() || 'BWF Synthetic',
          status: 'IDLE',
        }),
      );
      const token = await this.issueFreshTokenWith(manager, court.id);
      return {
        id: court.id,
        courtNumber: court.court_number,
        surfaceType: court.surface_type,
        status: 'READY' as const,
        matchCount: 0,
        liveMatch: null,
        shortCode: token.short_code,
        tokenHash: token.token_hash,
        expiresAt: token.expires_at.toISOString(),
        revokedAt: null,
      };
    });
  }

  async renewCourtToken(idOrSlug: string, courtId: string, user?: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);
    const court = await this.findCourtStrict(idOrSlug, courtId);
    return runInTransaction(this.dataSource, async (manager) => {
      const tokenRepo = repoOf(manager, CourtAccessToken);
      await tokenRepo.update(
        { court_id: court.id, revoked_at: IsNull() },
        { revoked_at: new Date() },
      );
      const token = await this.issueFreshTokenWith(manager, court.id);
      return {
        id: court.id,
        shortCode: token.short_code,
        tokenHash: token.token_hash,
        expiresAt: token.expires_at.toISOString(),
        revokedAt: null,
        status: 'READY' as const,
      };
    });
  }

  async revokeCourtToken(idOrSlug: string, courtId: string, user?: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);
    const court = await this.findCourtStrict(idOrSlug, courtId);
    const now = new Date();
    await this.tokenRepo.update(
      { court_id: court.id, revoked_at: IsNull() },
      { revoked_at: now },
    );
    return {
      id: court.id,
      revokedAt: now.toISOString(),
      status: 'REVOKED',
    };
  }

  async verifyUmpireCandidate(idOrSlug: string, query: string, user?: User) {
    const clean = (query || '').trim().toLowerCase();
    if (clean.length < 2) return { candidates: [] };

    const tournament = await this.resolveTournament(idOrSlug);
    if (tournament) assertHostOrAdmin(user, tournament);
    const userRepo = this.dataSource.getRepository(User);
    const users = await userRepo
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.city', 'city')
      .where('LOWER(u.name) LIKE :q OR LOWER(u.email) LIKE :q', { q: `%${clean}%` })
      .orderBy('u.name', 'ASC')
      .take(6)
      .getMany();

    if (users.length === 0) return { candidates: [] };

    const registeredIds = new Set<string>();
    if (tournament) {
      const regRepo = this.dataSource.getRepository(Registration);
      const ids = users.map((u) => u.id);
      const regs = await regRepo
        .createQueryBuilder('r')
        .select(['r.player_id', 'r.partner_id'])
        .where('r.tournament_id = :tid', { tid: tournament.id })
        .andWhere('r.status IN (:...statuses)', {
          statuses: [RegistrationStatus.CONFIRMED, RegistrationStatus.PARTIALLY_PAID],
        })
        .andWhere('(r.player_id IN (:...ids) OR r.partner_id IN (:...ids))', { ids })
        .getMany();
      for (const r of regs) {
        if (r.player_id) registeredIds.add(r.player_id);
        if (r.partner_id) registeredIds.add(r.partner_id);
      }
    }

    const maskEmail = (email: string) => {
      const [local, domain] = email.split('@');
      if (!domain) return email;
      return `${local.slice(0, 2)}***@${domain}`;
    };

    return {
      candidates: users.map((u) => ({
        id: u.id,
        name: u.name,
        emailMasked: maskEmail(u.email),
        city: u.city?.name || null,
        isTournamentPlayer: registeredIds.has(u.id),
      })),
    };
  }

  async verifyCourtCode(codeOrToken: string) {
    const needle = codeOrToken.trim();
    if (!needle) return null;

    const token = await this.tokenRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.court', 'c')
      .where('t.token_hash = :needle OR UPPER(t.short_code) = UPPER(:needle)', { needle })
      .orderBy('t.created_at', 'DESC')
      .getOne();

    if (!token || !token.court) return null;

    if (token.revoked_at) {
      return {
        valid: false,
        expired: true,
        reason: `Access for ${token.court.court_number} was revoked by the Host.`,
      };
    }
    if (token.expires_at.getTime() < Date.now()) {
      return {
        valid: false,
        expired: true,
        reason: `Court QR for ${token.court.court_number} has expired. Ask the Host to renew.`,
      };
    }

    // Find next active/upcoming match on this court
    const fixtures = await this.fixtureRepo
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.category', 'cat')
      .where('cat.tournament_id = :tid', { tid: token.court.tournament_id })
      .getMany();

    for (const f of fixtures) {
      const list: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      const nextMatch =
        list.find(
          (m) =>
            m.court?.toLowerCase() === token.court.court_number.toLowerCase() &&
            m.status !== 'COMPLETED' &&
            !m.qrExpired,
        ) ||
        list.find((m) => m.status !== 'COMPLETED' && !m.qrExpired);

      if (nextMatch) {
        token.last_active_at = new Date();
        await this.tokenRepo.save(token);
        return {
          valid: true,
          expired: false,
          tournamentId: token.court.tournament_id,
          category: f.category?.name,
          match: nextMatch,
        };
      }
    }

    return {
      valid: false,
      expired: false,
      reason: `No upcoming matches scheduled on ${token.court.court_number} yet.`,
    };
  }

  private async issueFreshToken(courtId: string) {
    return this.issueFreshTokenWith(undefined, courtId);
  }

  private async issueFreshTokenWith(
    manager: EntityManager | undefined,
    courtId: string,
  ) {
    const tokenRepo = manager
      ? repoOf(manager, CourtAccessToken)
      : this.tokenRepo;
    const code = `CRT-${randomBytes(2).toString('hex').toUpperCase()}`;
    const hash = randomBytes(12).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tokenRepo.save(
      tokenRepo.create({
        court_id: courtId,
        short_code: code,
        token_hash: hash,
        expires_at: expiresAt,
      }),
    );
  }

  private async findCourtStrict(idOrSlug: string, courtId: string) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    const court = await this.courtRepo.findOne({
      where: { id: courtId, tournament_id: tournament.id },
    });
    if (!court) throw new NotFoundException(`Court "${courtId}" not found`);
    return court;
  }

  private async resolveTournament(idOrSlug: string) {
    if (UUID_RE.test(idOrSlug)) {
      return this.tournamentRepo.findOne({ where: { id: idOrSlug } });
    }
    const bySlug = await this.tournamentRepo.findOne({ where: { slug: idOrSlug } });
    if (bySlug) return bySlug;
    if (idOrSlug === 'tour-1') {
      return this.tournamentRepo.findOne({ where: {}, order: { created_at: 'DESC' } });
    }
    return null;
  }
}
