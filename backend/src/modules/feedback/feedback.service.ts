import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
import {
  Feedback,
  FeedbackBossStatus,
  FeedbackProblemCategory,
  FeedbackRoleSource,
  FeedbackScope,
  FeedbackSentiment,
} from '../../database/entities/feedback.entity';
import { Tournament, TournamentStatus } from '../../database/entities/tournament.entity';
import { User } from '../../database/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';

export interface SubmitFeedbackDto {
  tournamentId?: string | null;
  roleSource?: FeedbackRoleSource;
  scope?: FeedbackScope;
  rating: number;
  problemCategory?: FeedbackProblemCategory;
  tags?: string[];
  comment?: string;
}

@Injectable()
export class FeedbackService implements OnModuleInit {
  private tableReady = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {}

  async onModuleInit() {
    await this.ensureTableExists();
  }

  async ensureTableExists() {
    if (this.tableReady) return;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS feedbacks (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NULL REFERENCES users(id) ON DELETE SET NULL,
        tournament_id uuid NULL REFERENCES tournaments(id) ON DELETE SET NULL,
        role_source varchar(20) NOT NULL DEFAULT 'PLAYER',
        scope varchar(20) NOT NULL DEFAULT 'TOURNAMENT',
        rating int NOT NULL,
        sentiment varchar(20) NOT NULL DEFAULT 'HAPPY',
        problem_category varchar(40) NOT NULL DEFAULT 'PRAISE_NONE',
        tags jsonb NOT NULL DEFAULT '[]'::jsonb,
        comment text NOT NULL DEFAULT '',
        boss_status varchar(20) NOT NULL DEFAULT 'OPEN',
        boss_note text NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_feedbacks_user_id ON feedbacks(user_id);
      CREATE INDEX IF NOT EXISTS idx_feedbacks_tournament_id ON feedbacks(tournament_id);
      CREATE INDEX IF NOT EXISTS idx_feedbacks_role_source ON feedbacks(role_source);
      CREATE INDEX IF NOT EXISTS idx_feedbacks_sentiment ON feedbacks(sentiment);
      CREATE INDEX IF NOT EXISTS idx_feedbacks_problem_category ON feedbacks(problem_category);
      CREATE INDEX IF NOT EXISTS idx_feedbacks_boss_status ON feedbacks(boss_status);
    `);
    this.tableReady = true;
  }

  static deriveSentiment(rating: number): FeedbackSentiment {
    if (rating >= 4) return FeedbackSentiment.HAPPY;
    if (rating === 3) return FeedbackSentiment.NEUTRAL;
    return FeedbackSentiment.UNHAPPY;
  }

  async submitFeedback(userId: string, dto: SubmitFeedbackDto) {
    await this.ensureTableExists();
    const rating = Math.round(Number(dto.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    const repo = this.dataSource.getRepository(Feedback);
    const roleSource =
      dto.roleSource === FeedbackRoleSource.HOST
        ? FeedbackRoleSource.HOST
        : FeedbackRoleSource.PLAYER;

    const validTournamentId =
      dto.tournamentId && UUID_REGEX.test(dto.tournamentId) ? dto.tournamentId : null;

    const scope =
      validTournamentId || dto.scope === FeedbackScope.TOURNAMENT
        ? FeedbackScope.TOURNAMENT
        : FeedbackScope.PLATFORM;

    if (scope === FeedbackScope.TOURNAMENT && validTournamentId) {
      const tour = await this.dataSource
        .getRepository(Tournament)
        .findOne({ where: { id: validTournamentId } });
      if (tour && tour.status !== TournamentStatus.COMPLETED) {
        throw new BadRequestException(
          'Tournament feedback opens only after the tournament is completed.',
        );
      }

      const existing = await repo.findOne({
        where: {
          user_id: userId,
          tournament_id: validTournamentId,
          role_source: roleSource,
        },
      });
      if (existing) {
        throw new BadRequestException(
          'You have already submitted feedback for this completed tournament.',
        );
      }
    }

    const category =
      dto.problemCategory &&
      Object.values(FeedbackProblemCategory).includes(dto.problemCategory)
        ? dto.problemCategory
        : rating >= 4
          ? FeedbackProblemCategory.PRAISE_NONE
          : FeedbackProblemCategory.REGISTRATION_UX;

    const entity = repo.create({
      user_id: userId,
      tournament_id: validTournamentId,
      role_source: roleSource,
      scope,
      rating,
      sentiment: FeedbackService.deriveSentiment(rating),
      problem_category: category,
      tags: Array.isArray(dto.tags) ? dto.tags.slice(0, 6) : [],
      comment: (dto.comment || '').trim(),
      boss_status: FeedbackBossStatus.OPEN,
    });

    const saved = await repo.save(entity);

    this.notifications.notifyRole('ADMIN', {
      type: 'FEEDBACK_SUBMITTED',
      title: `New ${roleSource === FeedbackRoleSource.HOST ? 'Host' : 'Player'} Feedback (${rating}★)`,
      message:
        saved.comment ||
        `Rated ${rating}/5 in ${saved.problem_category.replace(/_/g, ' ').toLowerCase()}.`,
      href: '/boss/feedback',
      tournamentId: validTournamentId ?? undefined,
    });

    return {
      submitted: true,
      id: saved.id,
      rating: saved.rating,
      sentiment: saved.sentiment,
      problemCategory: saved.problem_category,
      createdAt: saved.created_at,
    };
  }

  async listMyFeedback(userId: string) {
    await this.ensureTableExists();
    const repo = this.dataSource.getRepository(Feedback);
    const items = await repo.find({
      where: { user_id: userId },
      relations: { tournament: true },
      order: { created_at: 'DESC' },
      take: 30,
    });
    return items.map((f) => ({
      id: f.id,
      tournamentId: f.tournament_id,
      tournamentTitle: f.tournament?.title ?? null,
      roleSource: f.role_source,
      scope: f.scope,
      rating: f.rating,
      sentiment: f.sentiment,
      problemCategory: f.problem_category,
      tags: f.tags ?? [],
      comment: f.comment,
      bossStatus: f.boss_status,
      bossNote: f.boss_note,
      createdAt: f.created_at,
    }));
  }

  /**
   * Seeds realistic Player & Host feedback across existing users & tournaments
   * if the feedbacks table is currently empty, so Boss analytics immediately
   * reflect real-world badminton pain points and sentiment trends.
   */
  async ensureSeededFeedback(): Promise<void> {
    await this.ensureTableExists();
    const repo = this.dataSource.getRepository(Feedback);
    const existingCount = await repo.count();
    if (existingCount > 0) return;

    const users = await this.dataSource.getRepository(User).find({ take: 25 });
    const tournaments = await this.dataSource
      .getRepository(Tournament)
      .find({ take: 10 });

    if (users.length === 0) return;

    const samples: Array<{
      role: FeedbackRoleSource;
      scope: FeedbackScope;
      rating: number;
      category: FeedbackProblemCategory;
      tags: string[];
      comment: string;
      daysAgo: number;
      status: FeedbackBossStatus;
      bossNote?: string;
    }> = [
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.TOURNAMENT,
        rating: 5,
        category: FeedbackProblemCategory.PRAISE_NONE,
        tags: ['Split UPI Smooth', 'Live Scoreboard'],
        comment:
          'Partner split UPI checkout worked in seconds and my family could watch point-by-point live.',
        daysAgo: 1,
        status: FeedbackBossStatus.ACKNOWLEDGED,
      },
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.TOURNAMENT,
        rating: 2,
        category: FeedbackProblemCategory.COURTS_SCHEDULING,
        tags: ['Court Delay', 'Wait Time'],
        comment:
          'Court 2 ran 40 minutes behind schedule after lunch. Need an automatic push alert when our match is delayed.',
        daysAgo: 2,
        status: FeedbackBossStatus.OPEN,
      },
      {
        role: FeedbackRoleSource.HOST,
        scope: FeedbackScope.TOURNAMENT,
        rating: 5,
        category: FeedbackProblemCategory.PRAISE_NONE,
        tags: ['Court QR Umpires', 'Auto Brackets'],
        comment:
          'Printing court QRs for volunteers saved me 2 hours. Zero paper scorecards needed.',
        daysAgo: 2,
        status: FeedbackBossStatus.ACKNOWLEDGED,
      },
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.TOURNAMENT,
        rating: 4,
        category: FeedbackProblemCategory.UMPIRING_SCORING,
        tags: ['AI Voice Scoring', 'Quick Sync'],
        comment:
          'Scoreboard updated instantly on my phone. One rally had a 2-second undo correction but worked great.',
        daysAgo: 4,
        status: FeedbackBossStatus.OPEN,
      },
      {
        role: FeedbackRoleSource.HOST,
        scope: FeedbackScope.TOURNAMENT,
        rating: 3,
        category: FeedbackProblemCategory.PAYMENTS_REFUNDS,
        tags: ['Escrow Settlement', 'UTR Clarity'],
        comment:
          'Registration collection via Razorpay was smooth, but would love an instant ETA banner for host bank settlement.',
        daysAgo: 5,
        status: FeedbackBossStatus.ACKNOWLEDGED,
        bossNote: 'Added 4-step escrow pipeline breakdown in Boss & Host payout view.',
      },
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.PLATFORM,
        rating: 5,
        category: FeedbackProblemCategory.MATCHMAKING_PARTNERS,
        tags: ['Doubles Finder', 'ELO Match'],
        comment:
          'Found a solid net-play partner in Indiranagar with matching 1400 ELO instead of getting paired with a beginner.',
        daysAgo: 7,
        status: FeedbackBossStatus.RESOLVED,
      },
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.TOURNAMENT,
        rating: 1,
        category: FeedbackProblemCategory.PAYMENTS_REFUNDS,
        tags: ['Partner Rejected', 'Refund Wait'],
        comment:
          'My doubles partner cancelled before paying his half; unclear how fast my held UPI slot expires.',
        daysAgo: 9,
        status: FeedbackBossStatus.OPEN,
      },
      {
        role: FeedbackRoleSource.HOST,
        scope: FeedbackScope.TOURNAMENT,
        rating: 4,
        category: FeedbackProblemCategory.COURTS_SCHEDULING,
        tags: ['Court Consolidation', 'Queue'],
        comment:
          'Consolidating late-evening semis from 6 courts down to 2 courts worked cleanly.',
        daysAgo: 11,
        status: FeedbackBossStatus.RESOLVED,
      },
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.PLATFORM,
        rating: 3,
        category: FeedbackProblemCategory.REGISTRATION_UX,
        tags: ['Mobile Filters', 'City Search'],
        comment:
          'Browsing weekend tournaments on mobile is fast, want a one-tap filter for Under-19 vs Open.',
        daysAgo: 18,
        status: FeedbackBossStatus.OPEN,
      },
      {
        role: FeedbackRoleSource.HOST,
        scope: FeedbackScope.TOURNAMENT,
        rating: 2,
        category: FeedbackProblemCategory.UMPIRING_SCORING,
        tags: ['Voice Recognition', 'Hall Noise'],
        comment:
          'AI voice scoring struggled in a noisy 8-court hall; manual tap fallback saved us.',
        daysAgo: 24,
        status: FeedbackBossStatus.ACKNOWLEDGED,
        bossNote: 'Added noisy-hall manual +1 tap fallback & continuous 1-all/2-all parsing.',
      },
      {
        role: FeedbackRoleSource.PLAYER,
        scope: FeedbackScope.TOURNAMENT,
        rating: 5,
        category: FeedbackProblemCategory.PRAISE_NONE,
        tags: ['Match History', 'Point Timeline'],
        comment:
          'Love seeing my exact 21-point rally timeline in my profile after the match!',
        daysAgo: 35,
        status: FeedbackBossStatus.RESOLVED,
      },
      {
        role: FeedbackRoleSource.HOST,
        scope: FeedbackScope.PLATFORM,
        rating: 5,
        category: FeedbackProblemCategory.PRAISE_NONE,
        tags: ['Slot Expansion', 'Boss Approval'],
        comment:
          'Requested +8 extra Men Doubles slots mid-week and Boss approved it within minutes.',
        daysAgo: 46,
        status: FeedbackBossStatus.RESOLVED,
      },
    ];

    const now = Date.now();
    const rows: Feedback[] = samples.map((s, idx) => {
      const user = users[idx % users.length];
      const tournament =
        s.scope === FeedbackScope.TOURNAMENT && tournaments.length > 0
          ? tournaments[idx % tournaments.length]
          : null;
      const createdAt = new Date(now - s.daysAgo * 86_400_000);
      return repo.create({
        user_id: user.id,
        tournament_id: tournament?.id ?? null,
        role_source: s.role,
        scope: s.scope,
        rating: s.rating,
        sentiment: FeedbackService.deriveSentiment(s.rating),
        problem_category: s.category,
        tags: s.tags,
        comment: s.comment,
        boss_status: s.status,
        boss_note: s.bossNote ?? null,
        created_at: createdAt,
        updated_at: createdAt,
      });
    });

    await repo.save(rows);
  }
}
