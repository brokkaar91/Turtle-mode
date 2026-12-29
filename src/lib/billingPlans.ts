/**
 * What someone bought (Geoff, 2026-12-29). Pure, so it is tested. Google Play
 * product ids: the one payment `turtle_lifetime`, and the subscription
 * `turtle_premium` with one base plan, `monthly`. RevenueCat reports a
 * subscription either as "turtle_premium" with a plan id, or as
 * "turtle_premium:monthly".
 */

export const PREMIUM_SUBSCRIPTION = 'turtle_premium';
export const LIFETIME_PRODUCT = 'turtle_lifetime';

export type OwnedPlan = 'lifetime' | 'monthly' | 'other';

type Owned = { active: boolean; kind: string; productId: string | null };

/** The plan behind an active entitlement, or null without one. */
export function ownedPlan(e: Owned): OwnedPlan | null {
  if (!e.active) return null;
  const product = (e.productId ?? '').split(':')[0];
  if (e.kind === 'lifetime' || product === LIFETIME_PRODUCT) return 'lifetime';
  // "Other": a promotional grant, or anything RevenueCat names otherwise.
  return product === PREMIUM_SUBSCRIPTION ? 'monthly' : 'other';
}

/** For so many months paying per month costs less than paying once. It is said next to the price, so nobody finds out later. */
export function monthsCheaper(once: number, monthly: number): number | null {
  // In cents: 24.99 / 2.99 is not exact.
  const [a, b] = [Math.round(once * 100), Math.round(monthly * 100)];
  return b > 0 && a >= b ? Math.floor(a / b) : null;
}
