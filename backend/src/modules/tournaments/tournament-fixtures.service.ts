import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { repoOf, runInTransaction } from '../../common/database';
import { Draw, DrawType } from '../../database/entities/draw.entity';
import { Fixture } from '../../database/entities/fixture.entity';
import { Tournament } from '../../database/entities/tournament.entity';
import {
  FeeUnit,
  FixtureFormat,
  PartnerMode,
  TournamentCategory,
} from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import { LlmService } from '../ai/llm.service';
import { RatingsService } from '../ratings/ratings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { assertHostOrAdmin } from './access.helper';
import {
  AcceptMatchQrDto,
  GenerateFixturesDto,
  LockFixturesDto,
  MatchQrDto,
  PickerWheelDrawDto,
  TransferRefereeDto,
  UpdateFixtureMatchDto,
} from './dto/fixtures.dto';
import {
  advanceQualifiersAndWinners,
  buildCompassDraw,
  buildPoolsAndKnockout,
  buildRoundRobinLeague,
  buildSeededKnockout,
  buildSeededOrder,
  buildSwissRounds,
  createFairnessProof,
  createMatchQrCredentials,
  GeneratedMatch,
  GeneratedPool,
} from './tournament-fixtures.helpers';
import { TournamentCourtsService } from './tournament-courts.service';
import { pairPlayersByGenuineSkill } from './skill-pairing.helper';
import { UUID_RE } from './tournaments.helpers';

@Injectable()
export class TournamentFixturesService {
  constructor(
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(TournamentCategory)
    private readonly categoryRepo: Repository<TournamentCategory>,
    @InjectRepository(Fixture)
    private readonly fixtureRepo: Repository<Fixture>,
    @InjectRepository(Draw)
    private readonly drawRepo: Repository<Draw>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly courtsService: TournamentCourtsService,
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly ratings: RatingsService,
    private readonly llm: LlmService,
  ) {}

  async getFixtures(idOrSlug: string, categoryName = "Men's Doubles (BYOP)") {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) return { pools: [], matches: [], drawProof: null, isLocked: false };

    const category = await this.categoryRepo.findOne({
      where: { tournament_id: tournament.id, name: categoryName },
    });
    if (!category) return { pools: [], matches: [], drawProof: null, isLocked: false };

    const fixture = await this.fixtureRepo.findOne({
      where: { category_id: category.id },
    });
    if (!fixture) return { pools: [], matches: [], drawProof: null, isLocked: false };

    return {
      ...fixture.bracket_data,
      isLocked: fixture.is_locked,
    };
  }

  async runPickerWheelDraw(idOrSlug: string, dto: PickerWheelDrawDto, user: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);

    const skillMap = await this.ratings.lookupSkillsByName(tournament.id);
    const enriched = dto.players
      .filter((p) => p.name?.trim())
      .map((p) => {
        const skill = skillMap.get(p.name.trim().toLowerCase());
        return {
          name: p.name,
          phone: p.phone,
          skillLevel: skill?.label ?? p.skillLevel,
          genuineScore: skill?.score ?? 3,
          genuineSource: skill?.source ?? 'SELF',
          observed: skill?.observed ?? false,
        };
      });

    const pairs = pairPlayersByGenuineSkill(enriched);
    const { note: pairingNote, llmUsed } = await this.buildPairingNote(
      dto.category,
      pairs,
    );

    const proof = createFairnessProof({
      category: dto.category,
      pairs: pairs.map((p) => p.name),
      skillBands: enriched.map((p) => `${p.name}:${p.skillLevel}:${p.observed ? 'observed' : 'unrated'}`),
    });

    await runInTransaction(this.dataSource, async (manager) => {
      const category = await this.findOrCreateCategoryWith(
        manager,
        tournament.id,
        dto.category,
      );
      const drawer = await this.findDrawerUserWith(manager, tournament.host_id);
      if (!drawer) return;

      const drawRepo = repoOf(manager, Draw);
      await drawRepo.save(
        drawRepo.create({
          category_id: category.id,
          draw_type: DrawType.PARTNER_DRAW,
          verifiable_seed: proof.verifiableSeed,
          proof_hash: proof.proofHash,
          is_live: true,
          result_snapshot: { pairs },
          drawn_by: drawer.id,
        }),
      );
    });

    return {
      pairs,
      pairingMode: 'SKILL_BANDED_RANDOM',
      pairingNote,
      llmUsed,
      ...proof,
    };
  }

  private async buildPairingNote(
    category: string,
    pairs: Array<{ name: string; skillNote: string }>,
  ): Promise<{ note: string; llmUsed: boolean }> {
    const fallback = `Random partner draw inside genuine skill bands for ${category}. Host averages lead; partner averages help; unrated players stay in the newcomer pool.`;
    if (!this.llm.isConfigured()) return { note: fallback, llmUsed: false };

    const llmText = await this.llm.complete(
      [
        {
          role: 'system',
          content:
            'You explain badminton doubles partner draws for tournament hosts. Be brief, factual, and never invent ratings. Do not claim the draw was fully AI-decided; the pairing is skill-banded random.',
        },
        {
          role: 'user',
          content: `Category: ${category}\nPairs:\n${pairs
            .map((p) => `- ${p.name}: ${p.skillNote}`)
            .join('\n')}\nWrite 2 short sentences a host can read on court.`,
        },
      ],
      { maxTokens: 120 },
    );
    return llmText
      ? { note: llmText, llmUsed: true }
      : { note: fallback, llmUsed: false };
  }

  async generateFixtures(idOrSlug: string, dto: GenerateFixturesDto, user: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) {
      throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    }
    assertHostOrAdmin(user, tournament);

    const pastTopNames =
      dto.seedingMode === 'past_tournament' && dto.pastTournamentId
        ? await this.extractPastSeeds(dto.pastTournamentId)
        : [];

    const seeded = buildSeededOrder(dto.teams, pastTopNames);
    const { pools, matches } =
      dto.format === 'POOLS_KNOCKOUT'
        ? buildPoolsAndKnockout(seeded, dto.poolCount)
        : dto.format === 'ROUND_ROBIN'
        ? buildRoundRobinLeague(seeded)
        : dto.format === 'SWISS'
        ? buildSwissRounds(seeded)
        : dto.format === 'COMPASS'
        ? { pools: [], matches: buildCompassDraw(seeded) }
        : { pools: [], matches: buildSeededKnockout(seeded) };

    const proof = createFairnessProof({
      category: dto.category,
      seedingMode: dto.seedingMode,
      format: dto.format,
      seeded,
    });

    const drawProof = {
      ...proof,
      seedingMode: dto.seedingMode,
      format: dto.format,
      pastTournamentId: dto.pastTournamentId ?? null,
      generatedAt: new Date().toISOString(),
    };

    const matchesWithQr = matches.map((m) => ({
      ...m,
      ...createMatchQrCredentials(m.matchNumber),
      ...(m.status === 'COMPLETED' ? { qrExpired: true } : {}),
    }));
    const bracketData = { pools, matches: matchesWithQr, drawProof };

    const isLocked = await runInTransaction(this.dataSource, async (manager) => {
      const category = await this.findOrCreateCategoryWith(
        manager,
        tournament.id,
        dto.category,
      );
      const fixtureRepo = repoOf(manager, Fixture);
      const drawRepo = repoOf(manager, Draw);

      let fixture = await fixtureRepo.findOne({
        where: { category_id: category.id },
      });
      if (fixture) {
        fixture.bracket_data = bracketData;
      } else {
        fixture = fixtureRepo.create({
          category_id: category.id,
          bracket_data: bracketData,
          is_locked: false,
        });
      }
      await fixtureRepo.save(fixture);

      const drawer = await this.findDrawerUserWith(manager, tournament.host_id);
      if (drawer) {
        await drawRepo.save(
          drawRepo.create({
            category_id: category.id,
            draw_type: DrawType.BRACKET_DRAW,
            verifiable_seed: proof.verifiableSeed,
            proof_hash: proof.proofHash,
            is_live: true,
            result_snapshot: { seeded, format: dto.format },
            drawn_by: drawer.id,
          }),
        );
      }

      return fixture.is_locked;
    });

    const drawPayload = {
      type: 'DRAWS_PUBLISHED' as const,
      title: `Draws published · ${dto.category}`,
      message: `${bracketData.matches.length} matches scheduled for ${tournament.title}. Check your court & match slot!`,
      href: `/tournaments/${tournament.slug}/bracket`,
      tournamentId: tournament.id,
    };
    this.notifications.notifyTournament(tournament.id, drawPayload);
    this.notifications.notifyRole('PLAYER', drawPayload);

    return { ...bracketData, isLocked };
  }

  async setLock(idOrSlug: string, dto: LockFixturesDto, user: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);
    const category = await this.findOrCreateCategory(tournament.id, dto.category);
    const fixture = await this.fixtureRepo.findOne({ where: { category_id: category.id } });
    if (!fixture) return { isLocked: dto.locked };
    fixture.is_locked = dto.locked;
    await this.fixtureRepo.save(fixture);
    return { isLocked: fixture.is_locked };
  }

  async updateRoundScoringRules(
    idOrSlug: string,
    dto: { category: string; round: string; pointsPerSet: 11 | 15 | 21; bestOfSets: 1 | 3 },
    user: User,
  ) {
    const tournamentForAuth = await this.resolveTournament(idOrSlug);
    if (!tournamentForAuth) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournamentForAuth);
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    if (![11, 15, 21].includes(dto.pointsPerSet) || ![1, 3].includes(dto.bestOfSets)) {
      throw new BadRequestException('Invalid scoring rule: use 11/15/21 pts and Best of 1 or 3.');
    }

    const category = await this.findOrCreateCategory(tournament.id, dto.category);
    const fixture = await this.fixtureRepo.findOne({ where: { category_id: category.id } });
    if (!fixture) throw new NotFoundException('Fixtures not generated for this category yet');

    const matches: GeneratedMatch[] = Array.isArray(fixture.bracket_data?.matches)
      ? fixture.bracket_data.matches
      : [];
    const targetRound = dto.round.trim().toLowerCase();
    const updatedMatches = matches.map((m) =>
      m.round.trim().toLowerCase() === targetRound
        ? { ...m, pointsPerSet: dto.pointsPerSet, bestOfSets: dto.bestOfSets }
        : m,
    );

    const prevRules = (fixture.bracket_data?.roundRules || {}) as Record<
      string,
      { pointsPerSet: 11 | 15 | 21; bestOfSets: 1 | 3 }
    >;
    const roundRules = {
      ...prevRules,
      [dto.round.trim()]: { pointsPerSet: dto.pointsPerSet, bestOfSets: dto.bestOfSets },
    };

    fixture.bracket_data = {
      ...fixture.bracket_data,
      matches: updatedMatches,
      roundRules,
    };
    await this.fixtureRepo.save(fixture);

    return { matches: updatedMatches, roundRules };
  }

  async generateMatchQr(idOrSlug: string, matchId: string, dto: MatchQrDto, user: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);
    const category = await this.findOrCreateCategory(tournament.id, dto.category);
    const fixture = await this.fixtureRepo.findOne({ where: { category_id: category.id } });
    if (!fixture) throw new NotFoundException('Fixtures not generated yet');

    const matches: GeneratedMatch[] = Array.isArray(fixture.bracket_data?.matches)
      ? fixture.bracket_data.matches
      : [];

    let targetMatch: GeneratedMatch | undefined;
    const updated = matches.map((m) => {
      if (m.id !== matchId) return m;
      const isDone = m.status === 'COMPLETED';
      const creds =
        m.qrToken && m.qrCode
          ? { qrToken: m.qrToken, qrCode: m.qrCode, qrExpired: isDone || Boolean(m.qrExpired) }
          : createMatchQrCredentials(m.matchNumber);
      targetMatch = {
        ...m,
        ...creds,
        ...(dto.umpireName !== undefined ? { assignedUmpireName: dto.umpireName.trim() } : {}),
      };
      return targetMatch;
    });

    if (!targetMatch) throw new NotFoundException(`Match "${matchId}" not found`);
    fixture.bracket_data = { ...fixture.bracket_data, matches: updated };
    await this.fixtureRepo.save(fixture);
    return {
      tournamentId: tournament.id,
      category: category.name,
      match: targetMatch,
    };
  }

  async verifyUmpireQr(tokenOrCode: string, deviceId?: string) {
    const needle = tokenOrCode.trim();
    if (!needle) return { valid: false, expired: false, reason: 'Empty QR code' };

    const allFixtures = await this.fixtureRepo.find({
      relations: { category: true },
    });

    for (const f of allFixtures) {
      const matches: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      const found = matches.find(
        (m) =>
          m.qrToken === needle ||
          m.qrCode?.toUpperCase() === needle.toUpperCase(),
      );
      if (!found) continue;
      if (found.qrExpired || found.status === 'COMPLETED') {
        return {
          valid: false,
          expired: true,
          reason: 'Match is completed — this Umpire QR code has expired.',
          match: found,
        };
      }
      if (
        found.qrClaimed &&
        found.claimedByDeviceId &&
        (!deviceId || found.claimedByDeviceId !== deviceId)
      ) {
        return {
          valid: false,
          expired: false,
          claimed: true,
          reason: `This match QR is already active with ${found.assignedUmpireName || 'another referee'}. Ask the Host to transfer referee if needed.`,
          match: found,
        };
      }
      return {
        valid: true,
        expired: false,
        claimed: false,
        alreadyAccepted: Boolean(found.qrClaimed && deviceId && found.claimedByDeviceId === deviceId),
        tournamentId: f.category?.tournament_id,
        category: f.category?.name,
        match: found,
      };
    }

    const courtResult = await this.courtsService.verifyCourtCode(needle);
    if (courtResult) return courtResult;

    return { valid: false, expired: false, reason: 'Invalid or unrecognized Match or Court QR code.' };
  }

  async acceptMatchQr(idOrSlug: string, matchId: string, dto: AcceptMatchQrDto) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    const category = await this.findOrCreateCategory(tournament.id, dto.category);
    const fixture = await this.fixtureRepo.findOne({ where: { category_id: category.id } });
    if (!fixture) throw new NotFoundException('Fixtures not generated yet');

    const matches: GeneratedMatch[] = Array.isArray(fixture.bracket_data?.matches)
      ? fixture.bracket_data.matches
      : [];
    const target = matches.find((m) => m.id === matchId);
    if (!target) throw new NotFoundException(`Match "${matchId}" not found`);
    if (target.qrToken !== dto.token) {
      throw new BadRequestException('QR token is invalid or was transferred to a new referee.');
    }
    if (target.qrExpired || target.status === 'COMPLETED') {
      throw new BadRequestException('Match is completed and QR has expired.');
    }
    if (target.qrClaimed && target.claimedByDeviceId && target.claimedByDeviceId !== dto.deviceId) {
      throw new BadRequestException(
        `Match is already claimed by ${target.assignedUmpireName || 'another referee'}.`,
      );
    }

    const userRepo = this.dataSource.getRepository(User);
    let verifiedUser: User | null = null;
    if (dto.umpireUserId?.trim()) {
      verifiedUser = await userRepo.findOne({ where: { id: dto.umpireUserId.trim() } });
      if (!verifiedUser) {
        throw new BadRequestException('Selected player account was not found on Gelavu.');
      }
    } else if (dto.umpireName?.trim()) {
      const q = dto.umpireName.trim().toLowerCase();
      verifiedUser = await userRepo
        .createQueryBuilder('u')
        .where('LOWER(u.name) = :q OR LOWER(u.email) = :q', { q })
        .getOne();
      if (!verifiedUser) {
        throw new BadRequestException(
          'Only registered Gelavu players can officiate. Please select a verified player profile or register first.',
        );
      }
    } else {
      throw new BadRequestException('Please select your registered Gelavu player profile.');
    }

    let acceptedMatch: GeneratedMatch = target;
    const updated = matches.map((m) => {
      if (m.id !== matchId) return m;
      const finalName = verifiedUser.name;
      const now = new Date().toISOString();
      acceptedMatch = {
        ...m,
        qrClaimed: true,
        claimedByDeviceId: dto.deviceId,
        claimedAt: now,
        assignedUmpireName: finalName,
        assignedUmpireUserId: verifiedUser.id,
        umpireHistory: [
          ...(m.umpireHistory || []),
          { umpireName: finalName, umpireUserId: verifiedUser.id, action: 'CLAIMED', at: now },
        ],
      };
      return acceptedMatch;
    });

    fixture.bracket_data = { ...fixture.bracket_data, matches: updated };
    await this.fixtureRepo.save(fixture);
    return { accepted: true, match: acceptedMatch };
  }

  async transferReferee(idOrSlug: string, matchId: string, dto: TransferRefereeDto, user: User) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    assertHostOrAdmin(user, tournament);
    const category = await this.findOrCreateCategory(tournament.id, dto.category);
    const fixture = await this.fixtureRepo.findOne({ where: { category_id: category.id } });
    if (!fixture) throw new NotFoundException('Fixtures not generated yet');

    const matches: GeneratedMatch[] = Array.isArray(fixture.bracket_data?.matches)
      ? fixture.bracket_data.matches
      : [];
    const target = matches.find((m) => m.id === matchId);
    if (!target) throw new NotFoundException(`Match "${matchId}" not found`);
    if (target.status === 'COMPLETED' || target.qrExpired) {
      throw new BadRequestException('Cannot transfer a completed match.');
    }

    let transferredMatch: GeneratedMatch = target;
    const updated = matches.map((m) => {
      if (m.id !== matchId) return m;
      const freshCreds = createMatchQrCredentials(m.matchNumber);
      const nextName = dto.newUmpireName.trim();
      // Rotate QR credentials & clear old device claim while preserving 100% of live scores & point history
      transferredMatch = {
        ...m,
        ...freshCreds,
        qrClaimed: false,
        claimedByDeviceId: null,
        claimedAt: null,
        assignedUmpireName: nextName,
        umpireHistory: [
          ...(m.umpireHistory || []),
          { umpireName: nextName, action: 'TRANSFERRED', at: new Date().toISOString() },
        ],
      };
      return transferredMatch;
    });

    fixture.bracket_data = { ...fixture.bracket_data, matches: updated };
    await this.fixtureRepo.save(fixture);
    return { transferred: true, match: transferredMatch };
  }

  async updateMatch(
    idOrSlug: string,
    matchId: string,
    dto: UpdateFixtureMatchDto,
    user?: User,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException(`Tournament "${idOrSlug}" not found`);
    if (!dto.token) assertHostOrAdmin(user, tournament);
    const category = await this.findOrCreateCategory(tournament.id, dto.category);
    const fixture = await this.fixtureRepo.findOne({ where: { category_id: category.id } });
    if (!fixture) throw new NotFoundException('Fixtures not generated yet');

    const matches: GeneratedMatch[] = Array.isArray(fixture.bracket_data?.matches)
      ? fixture.bracket_data.matches
      : [];

    const target = matches.find((m) => m.id === matchId);
    if (!target) throw new NotFoundException(`Match "${matchId}" not found`);
    if (dto.token) {
      if (target.qrToken !== dto.token) {
        throw new BadRequestException('Referee session transferred or invalid token.');
      }
      if (target.qrExpired || target.status === 'COMPLETED') {
        throw new BadRequestException('Match is already completed and QR has expired.');
      }
      if (
        target.qrClaimed &&
        target.claimedByDeviceId &&
        dto.deviceId &&
        target.claimedByDeviceId !== dto.deviceId
      ) {
        throw new BadRequestException('Another referee owns this match session.');
      }
    }

    const updated = matches.map((m) => {
      if (m.id !== matchId) return m;
      const nextStatus = dto.status ?? m.status;
      return {
        ...m,
        ...(dto.score !== undefined ? { score: dto.score } : {}),
        ...(dto.winner !== undefined ? { winner: dto.winner } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.court !== undefined ? { court: dto.court } : {}),
        ...(dto.issueReason !== undefined ? { issueReason: dto.issueReason } : {}),
        ...(dto.t1Score !== undefined ? { t1Score: dto.t1Score } : {}),
        ...(dto.t2Score !== undefined ? { t2Score: dto.t2Score } : {}),
        ...(dto.servingSide !== undefined ? { servingSide: dto.servingSide } : {}),
        ...(dto.pointHistory !== undefined ? { pointHistory: dto.pointHistory } : {}),
        ...(nextStatus === 'COMPLETED'
          ? {
              qrExpired: true,
              ...(m.assignedUmpireName
                ? {
                    umpireHistory: [
                      ...(m.umpireHistory || []),
                      {
                        umpireName: m.assignedUmpireName,
                        action: 'COMPLETED' as const,
                        at: new Date().toISOString(),
                      },
                    ],
                  }
                : {}),
            }
          : {}),
      };
    });

    const pools: GeneratedPool[] = Array.isArray(fixture.bracket_data?.pools)
      ? fixture.bracket_data.pools
      : [];

    const advanced = advanceQualifiersAndWinners(pools, updated);
    fixture.bracket_data = { ...fixture.bracket_data, matches: advanced };
    await this.fixtureRepo.save(fixture);

    const changed = advanced.find((m) => m.id === matchId);
    if (changed) {
      const scoreText = changed.score || `${changed.t1Score ?? 0}-${changed.t2Score ?? 0}`;
      const isUpset =
        changed.status === 'COMPLETED' &&
        changed.seed1 &&
        changed.seed2 &&
        ((changed.winner === changed.team1 && changed.seed1 - changed.seed2 >= 3) ||
          (changed.winner === changed.team2 && changed.seed2 - changed.seed1 >= 3));

      const payload = {
        type: (changed.status === 'LIVE' ? 'MATCH_LIVE' : 'SCORE_UPDATED') as
          | 'MATCH_LIVE'
          | 'SCORE_UPDATED',
        title: isUpset
          ? `UPSET ALERT 🔥 · ${changed.winner}`
          : changed.status === 'COMPLETED'
            ? `Match completed · ${changed.court || 'Court'}`
            : `Live score · ${changed.team1} vs ${changed.team2}`,
        message: isUpset
          ? `${changed.winner} knocked out higher seed in ${changed.round} (${scoreText})!`
          : `${changed.team1} vs ${changed.team2} (${scoreText})`,
        href: `/tournaments/${tournament.slug}/bracket`,
        tournamentId: tournament.id,
      };
      this.notifications.notifyTournament(tournament.id, payload);
      this.notifications.notifyUser(tournament.host_id, {
        ...payload,
        href: `/host/tournaments/${tournament.id}/fixtures`,
      });
      if (isUpset) {
        this.notifications.notifyRole('ADMIN', payload);
      }
    }

    return { matches: advanced };
  }

  private async extractPastSeeds(pastTournamentId: string): Promise<string[]> {
    const pastFixtures = await this.fixtureRepo
      .createQueryBuilder('f')
      .innerJoin('f.category', 'c')
      .where('c.tournament_id = :tid', { tid: pastTournamentId })
      .getMany();

    const winners: string[] = [];
    for (const f of pastFixtures) {
      const matches: GeneratedMatch[] = Array.isArray(f.bracket_data?.matches)
        ? f.bracket_data.matches
        : [];
      for (const m of [...matches].reverse()) {
        if (m.winner && !winners.includes(m.winner)) winners.push(m.winner);
        if (m.team1 && !m.team1.includes('Winner') && !winners.includes(m.team1)) {
          winners.push(m.team1);
        }
        if (m.team2 && !m.team2.includes('Winner') && !winners.includes(m.team2)) {
          winners.push(m.team2);
        }
      }
    }
    return winners.slice(0, 8);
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

  private async findOrCreateCategory(tournamentId: string, name: string) {
    return this.findOrCreateCategoryWith(undefined, tournamentId, name);
  }

  private async findOrCreateCategoryWith(
    manager: EntityManager | undefined,
    tournamentId: string,
    name: string,
  ) {
    const categoryRepo = manager
      ? repoOf(manager, TournamentCategory)
      : this.categoryRepo;
    const found = await categoryRepo.findOne({
      where: { tournament_id: tournamentId, name },
    });
    if (found) return found;
    return categoryRepo.save(
      categoryRepo.create({
        tournament_id: tournamentId,
        name,
        category_type: name.toLowerCase().includes('singles')
          ? 'SINGLES'
          : 'DOUBLES',
        fixture_format: FixtureFormat.GROUPS_AND_KNOCKOUT,
        partner_mode: PartnerMode.BYOP,
        entry_fee: 1200,
        fee_unit: FeeUnit.PER_TEAM,
        max_slots: 64,
      }),
    );
  }

  private async findDrawerUser(hostId: string) {
    return this.findDrawerUserWith(undefined, hostId);
  }

  private async findDrawerUserWith(
    manager: EntityManager | undefined,
    hostId: string,
  ) {
    const userRepo = manager ? repoOf(manager, User) : this.userRepo;
    return (
      (await userRepo.findOne({ where: { id: hostId } })) ??
      (await userRepo.findOne({ where: {} }))
    );
  }
}
