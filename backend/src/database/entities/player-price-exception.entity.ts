import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { numericTransformer } from '../transformers/numeric.transformer';

export type PlayerPriceExceptionType =
  | 'COMP'
  | 'WAIVE_PLATFORM_FEE'
  | 'CUSTOM_TOTAL'
  | 'PERCENT_OFF';

@Entity('player_price_exceptions')
export class PlayerPriceException {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  tournament_id: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  player_user_id: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  player_email: string | null;

  @Column({ type: 'varchar', length: 30, default: 'WAIVE_PLATFORM_FEE' })
  exception_type: PlayerPriceExceptionType;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  amount: number;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'timestamptz', nullable: true })
  expires_at: Date | null;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
