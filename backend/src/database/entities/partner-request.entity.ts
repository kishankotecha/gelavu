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

export enum PartnerRequestStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  CANCELLED = 'CANCELLED',
}

export type CourtRole = 'FRONT_NET' | 'BACK_SMASH' | 'LEFT_COURT' | 'RIGHT_COURT';
export type SplitPayStatus =
  | 'NONE'
  | 'AWAITING_BOTH'
  | 'SENDER_PAID'
  | 'RECIPIENT_PAID'
  | 'BOTH_PAID'
  | 'REFUNDED_CREDIT'
  | 'EXPIRED';

@Entity('partner_requests')
@Index(['sender_id', 'recipient_id', 'status'])
export class PartnerRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  sender_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @Index()
  @Column({ type: 'uuid' })
  recipient_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_id' })
  recipient: User;

  @Column({ type: 'uuid', nullable: true })
  tournament_id: string | null;

  @ManyToOne(() => Tournament, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'tournament_id' })
  tournament: Tournament | null;

  @Column({ type: 'varchar', length: 100, default: "Men's Doubles" })
  category: string;

  @Column({ type: 'varchar', length: 30, default: 'FRONT_NET' })
  court_role: CourtRole;

  @Column({ type: 'varchar', length: 300, nullable: true })
  message: string | null;

  @Column({ type: 'int', default: 0 })
  compatibility_score: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ai_reason: string | null;

  @Column({
    type: 'enum',
    enum: PartnerRequestStatus,
    default: PartnerRequestStatus.PENDING,
  })
  status: PartnerRequestStatus;

  @Column({ type: 'varchar', length: 30, default: 'NONE' })
  split_status: SplitPayStatus;

  @Column({ type: 'int', default: 0 })
  entry_fee_total: number;

  @Column({ type: 'int', default: 0 })
  sender_paid_amount: number;

  @Column({ type: 'int', default: 0 })
  recipient_paid_amount: number;

  @Column({ type: 'uuid', nullable: true })
  registration_id: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  expires_at: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
