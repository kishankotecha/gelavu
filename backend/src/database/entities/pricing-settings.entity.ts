import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { numericTransformer } from '../transformers/numeric.transformer';

@Entity('pricing_settings')
export class PricingSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 40, unique: true, default: 'DEFAULT' })
  code: string;

  @Column({ type: 'int', default: 500 })
  band1_max_entry: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 39,
    transformer: numericTransformer,
  })
  band1_fee: number;

  @Column({ type: 'int', default: 1500 })
  band2_max_entry: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 59,
    transformer: numericTransformer,
  })
  band2_fee: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 79,
    transformer: numericTransformer,
  })
  band3_fee: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 999,
    transformer: numericTransformer,
  })
  host_studio_fee: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 1499,
    transformer: numericTransformer,
  })
  private_room_pass: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 1499,
    transformer: numericTransformer,
  })
  featured_listing: number;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
