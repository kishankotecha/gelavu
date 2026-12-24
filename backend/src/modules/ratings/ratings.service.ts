import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { Fixture } from '../../database/entities/fixture.entity';
import { PlayerProfile } from '../../database/entities/player-profile.entity';
import {
  PlayerSkillRating,
  SkillRatingSource,
} from '../../database/entities/player-skill-rating.entity';
import {
  Registration,
  RegistrationStatus,
} from '../../database/entities/registration.entity';
import { Tournament, TournamentStatus } from '../../database/entities/tournament.entity';
import { TournamentCategory } from '../../database/entities/tournament-category.entity';
import { User } from '../../database/entities/user.entity';
import { UUID_RE } from '../tournaments/tournaments.helpers';
import { LlmService } from '../ai/llm.service';
import {
  SubmitHostRatingsDto,
  SubmitPartnerRatingDto,
} from './dto/ratings.dto';
import {
  blendGenuineSkill,
  clampSkillScore,
  scoreFromPlayingLevel,
  snapshotFromProfile,
} from './skill-rating.helpers';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(PlayerSkillRating)
    private readonly ratingRepo: Repository<PlayerSkillRating>,
    @InjectRepository(PlayerProfile)
    private readonly profileRepo: Repository<PlayerProfile>,
    @InjectRepository(Tournament)
    private readonly tournamentRepo: Repository<Tournament>,
    @InjectRepository(TournamentCategory)
    private readonly categoryRepo: Repository<TournamentCategory>,
    @InjectRepository(Registration)
    private readonly registrationRepo: Repository<Registration>,
    @InjectRepository(Fixture)
    private readonly fixtureRepo: Repository<Fixture>,
    private readonly llm: LlmService,
  ) {}

  llmStatus() {
    return this.llm.status();
  }

  async getHostBoard(hostId: string, idOrSlug: string) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.host_id !== hostId) {
      throw new ForbiddenException('Only the tournament host can open the rating board');
    }

    const [players, myRatings, canRate] = await Promise.all([
      this.listRateablePlayers(tournament.id),
      this.ratingRepo.find({
        where: {
          tournament_id: tournament.id,
          rater_user_id: hostId,
          source: SkillRatingSource.HOST,
        },
      }),
      this.hostCanRateNow(tournament),
    ]);

    const myMap = new Map(myRatings.map((r) => [r.subject_user_id, Number(r.skill_score)]));
    const ratedCount = myRatings.length;

    return {
      tournamentId: tournament.id,
      tournamentTitle: tournament.title,
      tournamentStatus: tournament.status,
      canRate,
      skippable: true,
      blocksFixtures: false,
      prompt: {
        show: canRate && ratedCount < players.length,
        title: canRate
          ? 'Seen them play? Optional 1–5 skill taps'
          : 'Ratings open after you have seen play',
        body: canRate
          ? 'Tap a level for players you actually watched. This updates their career rating on the player, and every later tournament already uses that chain. Skip anyone else. Fixtures and payouts never wait on this.'
          : 'We wait until matches are underway so you are not guessing from a registration form. Career host averages from earlier tournaments already power pairing.',
      },
      ratedCount,
      playerCount: players.length,
      players: players.map((p) => ({
        ...p,
        myScore: myMap.get(p.userId) ?? null,
      })),
    };
  }

  async submitHostRatings(
    hostId: string,
    idOrSlug: string,
    dto: SubmitHostRatingsDto,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.host_id !== hostId) {
      throw new ForbiddenException('Only the tournament host can rate players');
    }
    if (!(await this.hostCanRateNow(tournament))) {
      throw new BadRequestException(
        'Host ratings open after play starts, so scores reflect what you actually saw.',
      );
    }

    const allowed = new Set(
      (await this.listRateablePlayers(tournament.id)).map((p) => p.userId),
    );

    for (const item of dto.ratings) {
      if (!allowed.has(item.subjectUserId)) {
        throw new BadRequestException('You can only rate confirmed players in this tournament');
      }
      if (item.subjectUserId === hostId) {
        throw new BadRequestException('Hosts cannot rate themselves as a player here');
      }

      const score = clampSkillScore(item.skillScore);
      const existing = await this.ratingRepo.findOne({
        where: {
          tournament_id: tournament.id,
          rater_user_id: hostId,
          subject_user_id: item.subjectUserId,
          source: SkillRatingSource.HOST,
        },
      });

      if (existing) {
        existing.skill_score = score;
        await this.ratingRepo.save(existing);
      } else {
        await this.ratingRepo.save(
          this.ratingRepo.create({
            tournament_id: tournament.id,
            rater_user_id: hostId,
            subject_user_id: item.subjectUserId,
            partner_user_id: null,
            source: SkillRatingSource.HOST,
            skill_score: score,
            pair_score: null,
          }),
        );
      }

      await this.recomputeProfileAverages(item.subjectUserId);
    }

    return this.getHostBoard(hostId, tournament.id);
  }

  async getPartnerBoard(userId: string, idOrSlug: string) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException('Tournament not found');

    const duo = await this.findDoublesDuo(userId, tournament.id);
    if (!duo) {
      return {
        tournamentId: tournament.id,
        eligible: false,
        partner: null,
        myScore: null,
        prompt: {
          show: false,
          body: 'Partner ratings appear after a doubles event where your partner is a Gelavu player.',
        },
      };
    }

    const existing = await this.ratingRepo.findOne({
      where: {
        tournament_id: tournament.id,
        rater_user_id: userId,
        subject_user_id: duo.partnerId,
        source: SkillRatingSource.PARTNER,
      },
    });

    const canRate = await this.hostCanRateNow(tournament);

    return {
      tournamentId: tournament.id,
      eligible: true,
      canRate,
      partner: {
        userId: duo.partnerId,
        name: duo.partnerName,
      },
      myScore: existing ? Number(existing.skill_score) : null,
      myPairScore: existing?.pair_score != null ? Number(existing.pair_score) : null,
      prompt: {
        show: canRate && !existing,
        body: 'Optional: rate how your partner actually played. This stays on their player rating and chains into later tournaments. Skip if you prefer.',
      },
    };
  }

  async submitPartnerRating(
    userId: string,
    idOrSlug: string,
    dto: SubmitPartnerRatingDto,
  ) {
    const tournament = await this.resolveTournament(idOrSlug);
    if (!tournament) throw new NotFoundException('Tournament not found');

    const duo = await this.findDoublesDuo(userId, tournament.id);
    if (!duo) {
      throw new BadRequestException('No doubles partner found for this tournament');
    }
    if (dto.subjectUserId !== duo.partnerId) {
      throw new BadRequestException('You can only rate your own doubles partner');
    }

    const score = clampSkillScore(dto.skillScore);
    const pairScore = dto.pairScore != null ? clampSkillScore(dto.pairScore) : null;
    const existing = await this.ratingRepo.findOne({
      where: {
        tournament_id: tournament.id,
        rater_user_id: userId,
        subject_user_id: duo.partnerId,
        source: SkillRatingSource.PARTNER,
      },
    });

    if (existing) {
      existing.skill_score = score;
      existing.pair_score = pairScore;
      await this.ratingRepo.save(existing);
    } else {
      await this.ratingRepo.save(
        this.ratingRepo.create({
          tournament_id: tournament.id,
          rater_user_id: userId,
          subject_user_id: duo.partnerId,
          partner_user_id: userId,
          source: SkillRatingSource.PARTNER,
          skill_score: score,
          pair_score: pairScore,
        }),
      );
    }

    await this.recomputeProfileAverages(duo.partnerId);
    return this.getPartnerBoard(userId, tournament.id);
  }

  async lookupSkillsByName(tournamentId: string) {
    const regs = await this.registrationRepo.find({
      where: {
        tournament_id: tournamentId,
        status: Not(RegistrationStatus.CANCELLED),
      },
      relations: { player: { player_profile: true }, partner: { player_profile: true } },
    });

    for (const reg of regs) {
      await this.attachKnownPartner(reg);
    }

    const map = new Map<
      string,
      { userId: string; score: number; source: string; label: string; observed: boolean }
    >();

    const put = (user?: User | null) => {
      if (!user?.name) return;
      const snap = snapshotFromProfile(user.player_profile);
      map.set(user.name.trim().toLowerCase(), {
        userId: user.id,
        score: snap.score,
        source: snap.source,
        label: snap.label,
        observed: snap.isObserved,
      });
    };

    for (const r of regs) {
      put(r.player);
      put(r.partner);
    }
    return map;
  }

  async recomputeProfileAverages(userId: string) {
    let profile = await this.profileRepo.findOne({ where: { user_id: userId } });
    if (!profile) {
      profile = this.profileRepo.create({ user_id: userId });
    }

    const hostRows = await this.ratingRepo.find({
      where: { subject_user_id: userId, source: SkillRatingSource.HOST },
    });
    const partnerRows = await this.ratingRepo.find({
      where: { subject_user_id: userId, source: SkillRatingSource.PARTNER },
    });

    const hostCount = hostRows.length;
    const partnerCount = partnerRows.length;
    const hostAvg =
      hostCount > 0
        ? hostRows.reduce((s, r) => s + Number(r.skill_score), 0) / hostCount
        : null;
    const partnerAvg =
      partnerCount > 0
        ? partnerRows.reduce((s, r) => s + Number(r.skill_score), 0) / partnerCount
        : null;

    const blended = blendGenuineSkill(
      hostAvg,
      hostCount,
      partnerAvg,
      partnerCount,
      scoreFromPlayingLevel(profile.playing_level),
    );

    profile.host_skill_avg = hostAvg != null ? Math.round(hostAvg * 100) / 100 : null;
    profile.host_skill_count = hostCount;
    profile.partner_skill_avg =
      partnerAvg != null ? Math.round(partnerAvg * 100) / 100 : null;
    profile.partner_skill_count = partnerCount;
    profile.genuine_skill_score = blended.score;
    profile.genuine_skill_source = blended.source;
    await this.profileRepo.save(profile);
  }

  private async listRateablePlayers(tournamentId: string) {
    const regs = await this.registrationRepo.find({
      where: {
        tournament_id: tournamentId,
        status: RegistrationStatus.CONFIRMED,
      },
      relations: {
        player: { player_profile: true },
        partner: { player_profile: true },
        category: true,
      },
      order: { created_at: 'ASC' },
    });

    for (const reg of regs) {
      await this.attachKnownPartner(reg);
    }

    const seen = new Set<string>();
    const players: Array<{
      userId: string;
      name: string;
      category: string;
      hostAvg: number | null;
      hostCount: number;
      partnerAvg: number | null;
      genuineScore: number;
      genuineSource: string;
      skillLabel: string;
    }> = [];

    const push = (user: User | null | undefined, category: string) => {
      if (!user || seen.has(user.id)) return;
      seen.add(user.id);
      const snap = snapshotFromProfile(user.player_profile);
      players.push({
        userId: user.id,
        name: user.name,
        category,
        hostAvg: snap.hostAvg,
        hostCount: snap.hostCount,
        partnerAvg: snap.partnerAvg,
        genuineScore: snap.score,
        genuineSource: snap.source,
        skillLabel: snap.label,
      });
    };

    for (const r of regs) {
      const category = r.category?.name || 'Open';
      push(r.player, category);
      push(r.partner, category);
    }
    return players;
  }

  private async hostCanRateNow(tournament: Tournament): Promise<boolean> {
    if (
      tournament.status === TournamentStatus.LIVE ||
      tournament.status === TournamentStatus.COMPLETED
    ) {
      return true;
    }

    const categories = await this.categoryRepo.find({
      where: { tournament_id: tournament.id },
      select: { id: true },
    });
    if (categories.length === 0) return false;
    const fixtures = await this.fixtureRepo.find({
      where: { category_id: In(categories.map((c) => c.id)) },
    });
    return fixtures.some((fixture) => {
      const matches = Array.isArray(fixture.bracket_data?.matches)
        ? fixture.bracket_data.matches
        : [];
      return matches.some(
        (m: { status?: string }) => m.status === 'COMPLETED' || m.status === 'LIVE',
      );
    });
  }

  private async attachKnownPartner(reg: Registration) {
    if (reg.partner_id) return;
    const userRepo = this.registrationRepo.manager.getRepository(User);
    let partner: User | null = null;
    if (reg.partner_phone?.trim()) {
      partner = await userRepo.findOne({
        where: { phone: reg.partner_phone.trim() },
        relations: { player_profile: true },
      });
    }
    if (!partner && reg.partner_name?.trim()) {
      const matches = await userRepo.find({
        where: { name: reg.partner_name.trim() },
        relations: { player_profile: true },
        take: 2,
      });
      if (matches.length === 1) partner = matches[0];
    }
    if (!partner || partner.id === reg.player_id) return;
    reg.partner_id = partner.id;
    reg.partner = partner;
    await this.registrationRepo.save(reg);
  }

  private async findDoublesDuo(userId: string, tournamentId: string) {
    const asPlayer = await this.registrationRepo.findOne({
      where: {
        tournament_id: tournamentId,
        player_id: userId,
        status: RegistrationStatus.CONFIRMED,
      },
      relations: { partner: true, category: true },
    });
    if (asPlayer?.partner_id && asPlayer.partner) {
      return {
        partnerId: asPlayer.partner_id,
        partnerName: asPlayer.partner.name,
      };
    }

    const asPartner = await this.registrationRepo.findOne({
      where: {
        tournament_id: tournamentId,
        partner_id: userId,
        status: RegistrationStatus.CONFIRMED,
      },
      relations: { player: true, category: true },
    });
    if (asPartner?.player) {
      return {
        partnerId: asPartner.player_id,
        partnerName: asPartner.player.name,
      };
    }
    return null;
  }

  private async resolveTournament(idOrSlug: string) {
    if (UUID_RE.test(idOrSlug)) {
      return this.tournamentRepo.findOne({ where: { id: idOrSlug } });
    }
    return this.tournamentRepo.findOne({ where: { slug: idOrSlug } });
  }
}
