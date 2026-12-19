import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Tournament } from './tournament.entity';

export enum FeedbackRoleSource {
  PLAYER = 'PLAYER',
  HOST = 'HOST',
}

export enum FeedbackScope {
  TOURNAMENT = 'TOURNAMENT',
  PLATFORM = 'PLATFORM',
}

export enum FeedbackSentiment {
  HAPPY = 'HAPPY',
  NEUTRAL = 'NEUTRAL',
  UNHAPPY = 'UNHAPPY',
}

export enum FeedbackProblemCategory {
  COURTS_SCHEDULING = 'COURTS_SCHEDULING',
  UMPIRING_SCORING = 'UMPIRING_SCORING',
  PAYMENTS_REFUNDS = 'PAYMENTS_REFUNDS',
  MATCHMAKING_PARTNERS = 'MATCHMAKING_PARTNERS',
  REGISTRATION_UX = 'REGISTRATION_UX',
  PRAISE_NONE = 'PRAISE_NONE',
}

export enum FeedbackBossStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}

@Entity('feedbacks')
export class Feedback {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  user_id: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  tournament_id: string | null;

  @ManyToOne(() => Tournament, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'tournament_id' })
  tournament: Tournament | null;

  @Index()
  @Column({ type: 'varchar', length: 20, default: FeedbackRoleSource.PLAYER })
  role_source: FeedbackRoleSource;

  @Column({ type: 'varchar', length: 20, default: FeedbackScope.TOURNAMENT })
  scope: FeedbackScope;

  @Column({ type: 'int' })
  rating: number;

  @Index()
  @Column({ type: 'varchar', length: 20, default: FeedbackSentiment.HAPPY })
  sentiment: FeedbackSentiment;

  @Index()
  @Column({
    type: 'varchar',
    length: 40,
    default: FeedbackProblemCategory.PRAISE_NONE,
  })
  problem_category: FeedbackProblemCategory;

  @Column({ type: 'jsonb', default: [] })
  tags: string[];

  @Column({ type: 'text', default: '' })
  comment: string;

  @Index()
  @Column({ type: 'varchar', length: 20, default: FeedbackBossStatus.OPEN })
  boss_status: FeedbackBossStatus;

  @Column({ type: 'text', nullable: true })
  boss_note: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
