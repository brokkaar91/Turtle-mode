import { router } from 'expo-router';
import { create } from 'zustand';

import { BILLING_ENABLED, FREE_MONTH_DAYS, PREMIUM_PREVIEW, type PlanKind } from '@/config/billing';
import { getSetting, setSetting } from '@/db/repositories';
import { LIFETIME_PRODUCT, PREMIUM_SUBSCRIPTION } from '@/lib/billingPlans';
import { standing, type Standing } from '@/lib/freeMonth';
import { FREE_ENTITLEMENT, type Entitlement } from '@/lib/premium';
import { billingAvailable, configureBilling, fetchEntitlement } from '@/services/billing';

/**
 * What is open for this person: everything in the free month and with Premium,
 * one app after it. The month is only a date on the phone (src/lib/freeMonth.ts).
 * The last entitlement the store confirmed is kept too, so Premium keeps working
 * offline until a few days after its expiry (src/lib/premium.ts). With billing
 * switched off in this build, everything is open.
 */

type PremiumState = Standing & {
  loaded: boolean;
  /** What was bought, as the store last said. */
  entitlement: Entitlement;
  /** When the free month began; null as long as the first setup runs. */
  monthStart: number | null;
  /** The card on Today that explains the month was read (src/components/FreeMonthCard.tsx). */
  monthSeen: boolean;
  /** Something was bought on this phone at some time. */
  hadPremium: boolean;
  /** Purchases can be made in this build. */
  available: boolean;

  load: () => Promise<void>;
  /** The setup is done: the free month begins. Once; it never begins again. In a build without prices it waits for the one that has them. */
  startMonth: (now?: number) => Promise<void>;
  seeMonth: () => Promise<void>;
  /** Start asking the payment service: from the screens about Premium, and at every start for whoever bought something. */
  connect: () => void;
  refresh: () => Promise<void>;
  apply: (e: Entitlement) => Promise<void>;
  /** After "Delete everything": what was bought and the date of the month stay. */
  keep: () => Promise<void>;
};

const MONTH = 'freeMonthStart';
const MONTH_SEEN = 'freeMonthSeen';

function stand(e: Entitlement, monthStart: number | null, now = Date.now()): Standing {
  return BILLING_ENABLED ? standing(e, monthStart, now) : { entitled: true, plan: null, freeUntil: null };
}

export const usePremium = create<PremiumState>((set, get) => ({
  loaded: false,
  entitlement: FREE_ENTITLEMENT,
  monthStart: null,
  ...stand(FREE_ENTITLEMENT, null),
  monthSeen: false,
  hadPremium: false,
  available: billingAvailable(),

  async load() {
    const [cached, hadPremium, buying, monthStart, monthSeen, setUp] = await Promise.all([
      getSetting<Entitlement>('entitlement', FREE_ENTITLEMENT),
      getSetting('hadPremium', false),
      getSetting('purchaseStarted', false),
      getSetting<number | null>(MONTH, null),
      getSetting(MONTH_SEEN, false),
      getSetting('onboardingDone', false),
    ]);
    set({ loaded: true, entitlement: cached, monthStart, monthSeen, ...stand(cached, monthStart), hadPremium: hadPremium || cached.active });
    // Set up before there was a free month: it begins now.
    if (setUp) await get().startMonth();
    // Whoever never bought anything sends nothing when the app opens: src/data/legal.json promises it.
    // A purchase that was still being processed counts as bought, or it would never arrive.
    if (cached.active || hadPremium || buying) get().connect();
  },

  async startMonth(now = Date.now()) {
    if (!BILLING_ENABLED || get().monthStart !== null) return;
    set({ monthStart: now, ...stand(get().entitlement, now, now) });
    await setSetting(MONTH, now);
  },

  async seeMonth() {
    set({ monthSeen: true });
    await setSetting(MONTH_SEEN, true);
  },

  connect() {
    configureBilling((e) => void get().apply(e));
    // The store's answer replaces the cache; offline, the cache stands.
    void get().refresh();
  },

  async refresh() {
    const fresh = await fetchEntitlement();
    if (fresh) await get().apply(fresh);
    // Nothing was asked, or offline. Time still passes: the free month and a cached expiry run out.
    else set(stand(get().entitlement, get().monthStart));
  },

  async apply(e) {
    const hadPremium = get().hadPremium || e.active;
    set({ entitlement: e, ...stand(e, get().monthStart), hadPremium });
    await Promise.all([setSetting('entitlement', e), setSetting('hadPremium', hadPremium)]);
  },

  async keep() {
    const { entitlement, hadPremium, monthStart } = get();
    set({ monthSeen: false });
    await Promise.all([setSetting('entitlement', entitlement), setSetting('hadPremium', hadPremium), setSetting(MONTH, monthStart), setSetting(MONTH_SEEN, false)]);
  },
}));

let lastExpiryRefresh = 0;

/**
 * For code outside React: is every app guarded right now? Checked against the
 * clock too, because the detection runs for days in the background without the
 * app being opened: the free month and a cancelled subscription must end when
 * they end, not the next time someone opens Protecturtle.
 */
export function isPremium(now = Date.now()): boolean {
  const state = usePremium.getState();
  if (!state.entitled) return false;
  if (stand(state.entitlement, state.monthStart, now).entitled) return true;
  // It ends now (the listeners in the root layout tell the native side), and
  // the store is asked in case a subscription renewed.
  // Deferred: this can be asked while a screen renders.
  setTimeout(() => usePremium.setState((s) => stand(s.entitlement, s.monthStart)), 0);
  if (now - lastExpiryRefresh > 60_000) {
    lastExpiryRefresh = now;
    void state.refresh();
  }
  return false;
}

/** Guard for what the free version does not have. True when it may go ahead; otherwise the prices open. */
export function requirePremium(): boolean {
  if (isPremium()) return true;
  router.push('/paywall');
  return false;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Test builds only: see the app in its free month, after it, or as someone who
 * pays. Nothing is bought, and it goes through the same rules as the real thing.
 */
export async function pretend(as: 'month' | 'after' | PlanKind): Promise<void> {
  if (!PREMIUM_PREVIEW) return;
  const now = Date.now();
  if (as === 'month' || as === 'after') {
    const monthStart = as === 'month' ? now : now - (FREE_MONTH_DAYS + 2) * DAY_MS;
    usePremium.setState({ entitlement: FREE_ENTITLEMENT, monthStart, hadPremium: false, ...stand(FREE_ENTITLEMENT, monthStart, now) });
    return usePremium.getState().keep();
  }
  const once = as === 'lifetime';
  return usePremium.getState().apply({
    active: true,
    kind: once ? 'lifetime' : 'subscription',
    expiresAt: once ? null : now + FREE_MONTH_DAYS * DAY_MS,
    willRenew: !once,
    productId: once ? LIFETIME_PRODUCT : `${PREMIUM_SUBSCRIPTION}:monthly`,
    checkedAt: now,
    purchasedAt: now,
  });
}
