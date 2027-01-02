import { PROEF } from '@/config/trial';
import PRICES from '@/data/prices.json';
import { language } from '@/i18n';

/**
 * Premium (Geoff, 2026-12-29).
 *
 * One app is free, for good. The first month all of them are, inside the app
 * and without payment details (src/lib/freeMonth.ts). After that they are paid
 * once, or per month. No yearly plan, and no offer that ends.
 *
 * Purchases go through RevenueCat on top of Google Play Billing. The products
 * live in Play Console (store/GOOGLE-PLAY.md); the ids below must match what is
 * set up there and in the RevenueCat dashboard. Nothing here is a secret: the
 * RevenueCat Android key is a public SDK key (goog_…), made to ship inside the
 * app. The secret key (sk_…) never goes in the app or the repo.
 */

/**
 * Off = no prices anywhere, and every app guarded. Only for the first file at Google Play (profile "first" in eas.json): prices can be
 * made there once a file is in. scripts/check-build.py stops any other store file in which nobody can pay.
 */
export const BILLING_ENABLED = process.env.EXPO_PUBLIC_BILLING !== 'off';

/** Public RevenueCat SDK key for Android, from eas.json (see above). The test app never talks to it. */
export const REVENUECAT_ANDROID_KEY = PROEF ? '' : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';

/**
 * Test builds only: buying costs nothing and goes through at once, and More has
 * buttons to look at the free month, the day after it and Premium
 * (src/deal/TestCard.tsx). Never set this for a store build.
 */
export const PREMIUM_PREVIEW = process.env.EXPO_PUBLIC_PREMIUM_PREVIEW === '1';

/** The one entitlement in RevenueCat that every paid product unlocks. */
export const ENTITLEMENT_ID = 'premium';

/** The RevenueCat offering behind the price screen. */
export const OFFERING_DEFAULT = 'default';

/** How long every app is free to begin with. The texts say "a month". */
export const FREE_MONTH_DAYS = 30;

export type PlanKind = 'lifetime' | 'monthly';

/** What is on sale, as the screen shows it. The first one is chosen already. */
export const PLAN_ORDER: PlanKind[] = ['lifetime', 'monthly'];

/**
 * The listed prices in euro. The website reads the same file. The price screen
 * always prefers what Google Play returns, in the buyer's own currency; these
 * are for when the store cannot be reached.
 */
export const PLAN_AMOUNTS: Record<PlanKind, number> = PRICES;

/** "€24.99", and "€ 24,99" in Dutch, the way Google Play writes it: with a space that never breaks. */
export function euro(amount: number, digits = 2): string {
  const text = amount.toFixed(digits);
  return language() === 'nl' ? `€\u00a0${text.replace('.', ',')}` : `€${text}`;
}

/** Where Google Play lets people manage or cancel a subscription. */
export const PLAY_SUBSCRIPTIONS_URL = 'https://play.google.com/store/account/subscriptions';
