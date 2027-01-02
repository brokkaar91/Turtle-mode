import { FREE_MONTH_DAYS } from '../../config/billing';
import { freeMonthEnds, freeMonthReminder, standing } from '../freeMonth';
import { FREE_ENTITLEMENT, type Entitlement } from '../premium';

const DAY = 24 * 60 * 60 * 1000;
// Tuesday 29 December 2026, 14:00.
const START = new Date(2026, 11, 29, 14, 0).getTime();
const END = new Date(2027, 0, 29, 6, 0).getTime();
const once: Entitlement = { ...FREE_ENTITLEMENT, active: true, kind: 'lifetime', productId: 'turtle_lifetime' };
const monthly = (expiresAt: number, willRenew: boolean): Entitlement => ({ ...once, kind: 'subscription', productId: 'turtle_premium:monthly', expiresAt, willRenew });

describe('how long the free month is', () => {
  it('is 30 whole days, and ends in the morning, when a new day begins', () => {
    expect(FREE_MONTH_DAYS).toBe(30);
    expect(freeMonthEnds(START)).toBe(END);
    expect(END - START).toBeGreaterThanOrEqual(30 * DAY);
  });

  it('never ends in the middle of a day or an evening, whenever it began', () => {
    for (const hour of [0, 3, 6, 9, 17, 23]) {
      const start = new Date(2027, 2, 5, hour, 20).getTime();
      const end = freeMonthEnds(start);
      expect(new Date(end).getHours()).toBe(6);
      // The clocks change in between: it is a day by the clock, not by the hour.
      expect(end - start).toBeGreaterThanOrEqual(30 * DAY - 60 * 60 * 1000);
      expect(end - start).toBeLessThanOrEqual(31 * DAY);
    }
  });
});

describe('what someone has', () => {
  it('is everything during the setup, before the month begins', () => {
    expect(standing(FREE_ENTITLEMENT, null, START)).toEqual({ entitled: true, plan: null, freeUntil: null });
  });

  it('is everything in the month, and one app from the moment it ends', () => {
    expect(standing(FREE_ENTITLEMENT, START, START)).toEqual({ entitled: true, plan: null, freeUntil: END });
    expect(standing(FREE_ENTITLEMENT, START, END - 1)).toEqual({ entitled: true, plan: null, freeUntil: END });
    expect(standing(FREE_ENTITLEMENT, START, END)).toEqual({ entitled: false, plan: null, freeUntil: null });
  });

  it('names what was bought, and then the month no longer matters', () => {
    expect(standing(once, START, START + DAY)).toEqual({ entitled: true, plan: 'lifetime', freeUntil: null });
    expect(standing(once, START, END + 900 * DAY)).toEqual({ entitled: true, plan: 'lifetime', freeUntil: null });
    expect(standing(monthly(END + 5 * DAY, true), START, END + DAY)).toEqual({ entitled: true, plan: 'monthly', freeUntil: null });
  });

  it('falls back to what is left of the month, or to one app, when a monthly plan ends', () => {
    const stopped = monthly(START + 5 * DAY, false);
    expect(standing(stopped, START, START + 6 * DAY)).toEqual({ entitled: true, plan: null, freeUntil: END });
    expect(standing(monthly(END + 5 * DAY, false), START, END + 6 * DAY)).toEqual({ entitled: false, plan: null, freeUntil: null });
  });
});

describe('the message before it ends', () => {
  it('comes two days before, in the afternoon, and says that nothing has to be done', () => {
    const r = freeMonthReminder(END, 3, START)!;
    expect(new Date(r.at)).toEqual(new Date(2027, 0, 27, 17, 0));
    expect(r.title).toBe('Your free month ends on 29\u00a0January');
    expect(r.body).toContain('one app for free');
    expect(r.body).toContain('don’t have to do anything');
  });

  it('sells nothing and hurries nobody', () => {
    const { title, body } = freeMonthReminder(END, 3, START)!;
    expect(`${title} ${body}`).not.toMatch(/€|\$|premium|buy|last|only|now|!/i);
  });

  it('stays away when nothing changes, when it was bought, and when it is too late', () => {
    expect(freeMonthReminder(END, 1, START)).toBeNull();
    expect(freeMonthReminder(END, 0, START)).toBeNull();
    expect(freeMonthReminder(null, 3, START)).toBeNull();
    expect(freeMonthReminder(END, 3, new Date(2027, 0, 27, 17, 0).getTime())).toBeNull();
  });
});
