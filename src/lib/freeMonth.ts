import { FREE_MONTH_DAYS } from '@/config/billing';
import { tr } from '@/i18n';

import { ownedPlan, type OwnedPlan } from './billingPlans';
import { newDayAt } from './deal';
import { formatDay } from './format';
import { FREE_APPS, entitlementValid, type Entitlement } from './premium';

/**
 * The first month he guards every app for free (Geoff, 2026-12-29). It runs in
 * the app itself: nobody fills in how they pay, so it can never turn into a
 * payment, and Google Play and RevenueCat hear nothing about it. After it, one
 * app of their choice stays free, and only then do we ask for money.
 */

/** When it ends: in the morning, when a new day begins, so no app loses its shield halfway through one. */
export function freeMonthEnds(start: number): number {
  const day = new Date(start);
  day.setDate(day.getDate() + FREE_MONTH_DAYS);
  return newDayAt(day).getTime();
}

export type Standing = {
  /** Every chosen app is guarded. The one flag the rest of the app asks. */
  entitled: boolean;
  /** What was bought and still runs; null when nothing was. */
  plan: OwnedPlan | null;
  /** Until when it is all free. Null when the month is over, has not begun, or no longer matters because Premium was bought. */
  freeUntil: number | null;
};

/** What someone has at this moment. Before the month begins (the first setup) everything is open too. */
export function standing(bought: Entitlement, monthStart: number | null, now: number): Standing {
  if (entitlementValid(bought, now)) return { entitled: true, plan: ownedPlan(bought), freeUntil: null };
  if (monthStart === null) return { entitled: true, plan: null, freeUntil: null };
  const until = freeMonthEnds(monthStart);
  return now < until ? { entitled: true, plan: null, freeUntil: until } : { entitled: false, plan: null, freeUntil: null };
}

/** Two days before, in the afternoon. */
const REMINDER = { days: 2, hour: 17 };

/**
 * One message before it ends, for whoever has more apps than the one that stays
 * free: what changes, and that nothing has to be done. It sells nothing.
 */
export function freeMonthReminder(freeUntil: number | null, apps: number, now: number): { at: number; title: string; body: string } | null {
  if (freeUntil === null || apps <= FREE_APPS) return null;
  const at = new Date(freeUntil);
  at.setDate(at.getDate() - REMINDER.days);
  at.setHours(REMINDER.hour, 0, 0, 0);
  if (at.getTime() <= now) return null;
  return {
    at: at.getTime(),
    title: tr('Your free month ends on {date}', { date: formatDay(freeUntil) }),
    body: tr('After that I guard one app for free, and you pick which. You don’t have to do anything.'),
  };
}
