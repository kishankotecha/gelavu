import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum WalletTxType {
  REFUND_CREDIT = 'REFUND_CREDIT',
  ENTRY_DEBIT = 'ENTRY_DEBIT',
  BOSS_CREDIT = 'BOSS_CREDIT',
  BOSS_DEBIT = 'BOSS_DEBIT',
}

@Entity('wallet_transactions')
export class WalletTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Index()
  @Column({ type: 'varchar', length: 30 })
  type: WalletTxType;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', length: 255 })
  description: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  reference_id: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
