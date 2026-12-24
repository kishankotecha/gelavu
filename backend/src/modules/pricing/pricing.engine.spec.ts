import { applyPlanDiscount, clampMoney, defaultPlatformFee } from './pricing.engine';
import { PricingSettings } from '../../database/entities/pricing-settings.entity';

describe('pricing.engine', () => {
  const settings = {
    band1_max_entry: 500,
    band1_fee: 39,
    band2_max_entry: 1500,
    band2_fee: 59,
    band3_fee: 79,
  } as PricingSettings;

  it('keeps the convenience fee on the published bands', () => {
    expect(defaultPlatformFee(400, settings)).toBe(39);
    expect(defaultPlatformFee(1200, settings)).toBe(59);
    expect(defaultPlatformFee(1500, settings)).toBe(79);
  });

  it('discounts only the Gelavu plan list price', () => {
    expect(applyPlanDiscount(999, 'FLAT', 200)).toBe(799);
    expect(applyPlanDiscount(1499, 'PERCENT', 10)).toBe(1349.1);
  });

  it('never returns a negative payable amount', () => {
    expect(clampMoney(-12)).toBe(0);
    expect(applyPlanDiscount(999, 'FLAT', 2000)).toBe(0);
  });
});
