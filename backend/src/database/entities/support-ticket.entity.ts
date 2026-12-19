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

export enum SupportRoleSource {
  PLAYER = 'PLAYER',
  HOST = 'HOST',
}

export enum SupportTargetChannel {
  GELAVU_SUPPORT = 'GELAVU_SUPPORT',
  HOST_SUPPORT = 'HOST_SUPPORT',
}

export enum SupportTicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
}

export interface SupportMessageEntry {
  id: string;
  senderRole: 'PLAYER' | 'HOST' | 'BOT' | 'BOSS';
  senderName: string;
  text: string;
  createdAt: string;
}

@Entity('support_tickets')
export class SupportTicket {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Index()
  @Column({ type: 'varchar', length: 20, default: SupportRoleSource.PLAYER })
  role_source: SupportRoleSource;

  @Index()
  @Column({
    type: 'varchar',
    length: 30,
    default: SupportTargetChannel.GELAVU_SUPPORT,
  })
  target_channel: SupportTargetChannel;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  tournament_id: string | null;

  @ManyToOne(() => Tournament, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'tournament_id' })
  tournament: Tournament | null;

  @Column({ type: 'varchar', length: 60, default: 'GENERAL' })
  category: string;

  @Column({ type: 'varchar', length: 180 })
  subject: string;

  @Column({ type: 'jsonb', default: [] })
  messages: SupportMessageEntry[];

  @Index()
  @Column({ type: 'varchar', length: 20, default: SupportTicketStatus.OPEN })
  status: SupportTicketStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
