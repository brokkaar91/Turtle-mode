import { PLAN_AMOUNTS } from '../../config/billing';
import { monthlyCost, valueSummary } from '../value';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 9, 4, 12).getTime();
const cost = (who: Partial<Parameters<typeof monthlyCost>[0]>, startedAt = NOW) => monthlyCost({ plan: null, freeUntil: null, ...who }, PLAN_AMOUNTS, NOW, startedAt);

describe('monthlyCost', () => {
  it('takes a monthly plan as it is', () => {
    expect(cost({ plan: 'monthly' })).toEqual({ perMonth: 2.99, plan: 'monthly' });
  });

  it('spreads one payment over the months since it was made', () => {
    expect(cost({ plan: 'lifetime', purchasedAt: NOW - 5 * DAY }).perMonth).toBeCloseTo(24.99);
    expect(cost({ plan: 'lifetime', purchasedAt: NOW - 95 * DAY }).perMonth).toBeCloseTo(24.99 / 4);
    // Without the date of the purchase: count from the start.
    expect(cost({ plan: 'lifetime', purchasedAt: null }, NOW - 40 * DAY).perMonth).toBeCloseTo(24.99 / 2);
  });

  it('costs nothing for one app, in the free month, or when it was given', () => {
    expect(cost({})).toEqual({ perMonth: 0, plan: 'free' });
    expect(cost({ freeUntil: NOW + DAY })).toEqual({ perMonth: 0, plan: 'month' });
    expect(cost({ plan: 'other' })).toEqual({ perMonth: 0, plan: 'other' });
  });
});

describe('valueSummary', () => {
  const monthly = { perMonth: 2.99, plan: 'monthly' as const };
  // 30 days, 62.4 minutes back each = 31 h 12 m.
  const month = Array.from({ length: 30 }, () => 62.4);

  it('gives the design example: 31 h back for €2.99, at €15 an hour', () => {
    const v = valueSummary(month, monthly, 15);
    expect(v.minutesBack).toBeCloseTo(1872);
    expect(v.cost).toBeCloseTo(2.99);
    expect(v.perHour).toBeCloseTo(0.0958, 3);
    expect(v.valueBack).toBeCloseTo(468);
    expect(Math.round(v.multiple!)).toBe(157);
    expect(v.breakEvenDay).toBe(1);
    expect(Math.round(v.costInMinutes)).toBe(12);
  });

  it('charges only the days measured', () => {
    const v = valueSummary([60, 60, 60], monthly, 15);
    expect(v.cost).toBeCloseTo(2.99 * (3 / 30));
  });

  it('never counts a day over the "before" as negative time', () => {
    expect(valueSummary([-30, 60], monthly, 15).minutesBack).toBe(60);
  });

  it('finds the day it tipped, or none yet', () => {
    const slow = valueSummary([1, 1, 1, 30], monthly, 10);
    // Four days cost 0.40, which is 2.4 minutes at €10 an hour: day 3.
    expect(slow.breakEvenDay).toBe(3);
    expect(valueSummary([0, 0], monthly, 15).breakEvenDay).toBeNull();
    expect(valueSummary([0, 0], monthly, 15).perHour).toBeNull();
  });

  it('when it cost nothing, there is no multiple and it was worth it from day 0', () => {
    const v = valueSummary(month, { perMonth: 0, plan: 'free' }, 15);
    expect(v.multiple).toBeNull();
    expect(v.breakEvenDay).toBe(0);
    expect(v.perHour).toBe(0);
  });
});
