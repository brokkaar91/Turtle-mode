import { PLAN_AMOUNTS, PLAN_ORDER } from '../../config/billing';
import { monthsCheaper, ownedPlan } from '../billingPlans';

const sub = (productId: string) => ({ active: true, kind: 'subscription', productId });

describe('what is on sale', () => {
  it('is one payment first, and per month for who wants to start small', () => {
    expect(PLAN_ORDER).toEqual(['lifetime', 'monthly']);
    expect(PLAN_AMOUNTS).toEqual({ lifetime: 24.99, monthly: 2.99 });
  });
});

describe('ownedPlan', () => {
  it('is null without Premium', () => {
    expect(ownedPlan({ active: false, kind: 'free', productId: null })).toBeNull();
  });
  it('reads both ways RevenueCat names a base plan', () => {
    expect(ownedPlan(sub('turtle_premium'))).toBe('monthly');
    expect(ownedPlan(sub('turtle_premium:monthly'))).toBe('monthly');
  });
  it('knows the one payment', () => {
    expect(ownedPlan({ active: true, kind: 'lifetime', productId: 'turtle_lifetime' })).toBe('lifetime');
  });
  it('calls anything else other', () => {
    expect(ownedPlan(sub('rc_promo_premium_monthly'))).toBe('other');
  });
});

describe('until when paying per month is cheaper', () => {
  it('is eight months at our prices: the ninth costs more than paying once', () => {
    const n = monthsCheaper(PLAN_AMOUNTS.lifetime, PLAN_AMOUNTS.monthly)!;
    expect(n).toBe(8);
    expect(n * PLAN_AMOUNTS.monthly).toBeLessThanOrEqual(PLAN_AMOUNTS.lifetime);
    expect((n + 1) * PLAN_AMOUNTS.monthly).toBeGreaterThan(PLAN_AMOUNTS.lifetime);
  });
  it('counts in cents, and with the prices Google Play gives in another country', () => {
    expect(monthsCheaper(29.9, 2.99)).toBe(10);
    expect(monthsCheaper(119, 14.9)).toBe(7);
  });
  it('says nothing when there is nothing to compare', () => {
    expect(monthsCheaper(24.99, 0)).toBeNull();
    expect(monthsCheaper(2, 2.99)).toBeNull();
  });
});
