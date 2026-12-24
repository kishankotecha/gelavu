import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { numericTransformer } from '../transformers/numeric.transformer';

export type PricingOfferScope = 'PLATFORM' | 'TOURNAMENT';
export type PricingOfferStatus = 'DRAFT' | 'LIVE' | 'PAUSED' | 'EXPIRED';
export type PricingDiscountType = 'FLAT' | 'PERCENT';
export type PricingOfferProduct =
  | 'HOST_STUDIO'
  | 'PRIVATE_ROOM_PASS'
  | 'FEATURED_LISTING'
  | 'ALL_GELAVU_PLANS';

@Entity('pricing_offers')
export class PricingOffer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  badge_label: string;

  @Column({ type: 'varchar', length: 20, default: 'CORAL' })
  badge_tone: string;

  @Column({ type: 'varchar', length: 20, default: 'TOURNAMENT' })
  scope: PricingOfferScope;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  tournament_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'HOST_STUDIO' })
  product: PricingOfferProduct;

  @Column({ type: 'varchar', length: 30, default: 'FLAT' })
  discount_type: PricingDiscountType;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  discount_value: number;

  @Column({ type: 'timestamptz' })
  starts_at: Date;

  @Column({ type: 'timestamptz' })
  ends_at: Date;

  @Column({ type: 'varchar', length: 20, default: 'DRAFT' })
  status: PricingOfferStatus;

  @Column({ type: 'text', nullable: true })
  internal_note: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
