import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Tournament } from './tournament.entity';
import { User } from './user.entity';
import { numericTransformer } from '../transformers/numeric.transformer';

export enum SkillRatingSource {
  HOST = 'HOST',
  PARTNER = 'PARTNER',
}

@Entity('player_skill_ratings')
@Unique('uq_skill_rating_once', [
  'tournament_id',
  'rater_user_id',
  'subject_user_id',
  'source',
])
export class PlayerSkillRating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  tournament_id: string;

  @ManyToOne(() => Tournament, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tournament_id' })
  tournament: Tournament;

  @Index()
  @Column({ type: 'uuid' })
  rater_user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'rater_user_id' })
  rater: User;

  @Index()
  @Column({ type: 'uuid' })
  subject_user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_user_id' })
  subject: User;

  @Column({ type: 'uuid', nullable: true })
  partner_user_id: string | null;

  @Column({ type: 'varchar', length: 20 })
  source: SkillRatingSource;

  @Column({
    type: 'decimal',
    precision: 3,
    scale: 1,
    transformer: numericTransformer,
  })
  skill_score: number;

  @Column({
    type: 'decimal',
    precision: 3,
    scale: 1,
    nullable: true,
    transformer: numericTransformer,
  })
  pair_score: number | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
