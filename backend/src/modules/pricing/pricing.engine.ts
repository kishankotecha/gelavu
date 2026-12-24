import { PricingOffer } from '../../database/entities/pricing-offer.entity';
import { PlayerPriceException } from '../../database/entities/player-price-exception.entity';
import { PricingSettings } from '../../database/entities/pricing-settings.entity';

export type PriceQuote = {
  entryFee: number;
  platformFee: number;
  discount: number;
  total: number;
  hostShare: number;
  offer: {
    id: string;
    name: string;
    badgeLabel: string;
    badgeTone: string;
    startsAt: string;
    endsAt: string;
  } | null;
  exceptionApplied: boolean;
  lockedPaidAmount: number | null;
  notes: string[];
};

export function clampMoney(value: number) {
  return Math.max(0, Math.round(value * 100) / 100);
}

export function defaultPlatformFee(entryFee: number, settings: PricingSettings) {
  if (entryFee < settings.band1_max_entry) return Number(settings.band1_fee);
  if (entryFee < settings.band2_max_entry) return Number(settings.band2_fee);
  return Number(settings.band3_fee);
}

export function isOfferLive(offer: PricingOffer, now = new Date()) {
  if (offer.status !== 'LIVE') return false;
  return offer.starts_at <= now && offer.ends_at >= now;
}

export function applyPlanDiscount(listPrice: number, type: string, value: number) {
  if (type === 'PERCENT') return clampMoney(listPrice * (1 - value / 100));
  return clampMoney(listPrice - value);
}

export const HOST_PLAN_PRODUCTS = [
  'HOST_STUDIO',
  'PRIVATE_ROOM_PASS',
  'FEATURED_LISTING',
  'ALL_GELAVU_PLANS',
] as const;

export const HOST_PLAN_DISCOUNTS = ['FLAT', 'PERCENT'] as const;

export function applyException(
  entryFee: number,
  platformFee: number,
  exception: PlayerPriceException,
) {
  if (exception.exception_type === 'COMP') {
    return { entryFee: 0, platformFee: 0 };
  }
  if (exception.exception_type === 'WAIVE_PLATFORM_FEE') {
    return { entryFee, platformFee: 0 };
  }
  if (exception.exception_type === 'PERCENT_OFF') {
    const factor = 1 - Number(exception.amount) / 100;
    return {
      entryFee: clampMoney(entryFee * factor),
      platformFee: clampMoney(platformFee * factor),
    };
  }
  if (exception.exception_type === 'CUSTOM_TOTAL') {
    const total = clampMoney(Number(exception.amount));
    const nextFee = Math.min(platformFee, total);
    return {
      entryFee: clampMoney(total - nextFee),
      platformFee: clampMoney(nextFee),
    };
  }
  return { entryFee, platformFee };
}
