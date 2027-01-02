import { FREE_ENTITLEMENT, type Entitlement } from '@/lib/premium';
import { isPremium, usePremium } from '@/store/premium';

const mockSettings = new Map<string, unknown>();
const mockConfigure = jest.fn();
const mockFetch = jest.fn(() => Promise.resolve(null));
jest.mock('expo-router', () => ({ router: { push: () => undefined } }));
jest.mock('@/config/billing', () => ({ BILLING_ENABLED: true, PREMIUM_PREVIEW: false, FREE_MONTH_DAYS: 30 }));
jest.mock('@/db/repositories', () => ({
  getSetting: (key: string, fallback: unknown) => Promise.resolve(mockSettings.has(key) ? mockSettings.get(key) : fallback),
  setSetting: (key: string, value: unknown) => Promise.resolve(void mockSettings.set(key, value)),
}));
jest.mock('@/services/billing', () => ({
  billingAvailable: () => true,
  configureBilling: (listener: unknown) => mockConfigure(listener),
  fetchEntitlement: () => mockFetch(),
}));

/** With or without prices in this build. */
const prices = (on: boolean) => void (jest.requireMock<{ BILLING_ENABLED: boolean }>('@/config/billing').BILLING_ENABLED = on);
const premium: Entitlement = { ...FREE_ENTITLEMENT, active: true, kind: 'lifetime', productId: 'turtle_lifetime' };

const DAY = 24 * 60 * 60 * 1000;
const NOON = new Date(2026, 11, 29, 12).getTime();

beforeEach(() => {
  jest.useFakeTimers({ now: NOON });
  usePremium.setState({ entitlement: FREE_ENTITLEMENT, monthStart: null, hadPremium: false, monthSeen: false });
  mockSettings.clear();
  prices(true);
  mockConfigure.mockClear();
  mockFetch.mockClear();
});

afterEach(() => jest.useRealTimers());

describe('the free month', () => {
  const later = (days: number) => jest.setSystemTime(NOON + days * DAY);
  const has = () => usePremium.getState();

  it('has everything open during the setup, and begins when that is done', async () => {
    await has().load();
    expect(has()).toMatchObject({ entitled: true, monthStart: null, freeUntil: null });
    await has().startMonth();
    expect(mockSettings.get('freeMonthStart')).toBe(NOON);
    expect(has()).toMatchObject({ entitled: true, plan: null, freeUntil: new Date(2027, 0, 29, 6).getTime() });
  });

  it('begins once: not again after a new start, nor after going through the setup again', async () => {
    await has().startMonth();
    later(10);
    await has().startMonth();
    mockSettings.set('onboardingDone', true);
    await has().load();
    expect(has().monthStart).toBe(NOON);
    expect(mockSettings.get('freeMonthStart')).toBe(NOON);
  });

  it('begins now for whoever used the app before there was one', async () => {
    mockSettings.set('onboardingDone', true);
    await has().load();
    expect(has().freeUntil).toBe(new Date(2027, 0, 29, 6).getTime());
    expect(mockSettings.get('freeMonthStart')).toBe(NOON);
  });

  it('waits for the first version with prices: nobody loses days of it in the test at Google', async () => {
    prices(false);
    await has().startMonth();
    mockSettings.set('onboardingDone', true);
    later(20);
    await has().load();
    expect(has()).toMatchObject({ entitled: true, monthStart: null, freeUntil: null });
    expect(mockSettings.has('freeMonthStart')).toBe(false);
    // The update with prices: a whole month from today.
    prices(true);
    later(40);
    await has().load();
    expect(mockSettings.get('freeMonthStart')).toBe(NOON + 40 * DAY);
    expect(isPremium()).toBe(true);
  });

  it('ends by the clock, also while the app runs in the background for weeks', async () => {
    await has().startMonth();
    later(29);
    expect(isPremium()).toBe(true);
    later(31);
    expect(isPremium()).toBe(false);
    jest.runOnlyPendingTimers();
    expect(has()).toMatchObject({ entitled: false, freeUntil: null });
  });

  it('is over when the app is opened after it, and stays over', async () => {
    mockSettings.set('onboardingDone', true).set('freeMonthStart', NOON - 40 * DAY);
    await has().load();
    expect(has()).toMatchObject({ entitled: false, plan: null, freeUntil: null });
    await has().startMonth();
    expect(has().entitled).toBe(false);
  });

  it('never talks to the payment service, not at the start, not in the middle and not at the end', async () => {
    mockSettings.set('onboardingDone', true);
    await has().load();
    for (const day of [1, 15, 29, 31, 60]) {
      later(day);
      isPremium();
      await has().refresh();
      await has().load();
    }
    expect(has().entitled).toBe(false);
    expect(mockConfigure).not.toHaveBeenCalled();
  });

  it('keeps its date, and what was bought, when everything else is deleted', async () => {
    await has().startMonth();
    await has().seeMonth();
    await has().apply(premium);
    mockSettings.clear();
    await has().keep();
    expect(Object.fromEntries(mockSettings)).toEqual({ entitlement: premium, hadPremium: true, freeMonthStart: NOON, freeMonthSeen: false });
  });

  it('gives way to what was bought', async () => {
    await has().startMonth();
    await has().apply(premium);
    expect(has()).toMatchObject({ entitled: true, plan: 'lifetime', freeUntil: null });
    later(400);
    expect(isPremium()).toBe(true);
  });
});

/** src/data/legal.json: the only network traffic is what Premium needs. */
describe('when the app opens', () => {
  it('asks the payment service nothing for someone who never bought anything', async () => {
    await usePremium.getState().load();
    expect(usePremium.getState().loaded).toBe(true);
    expect(mockConfigure).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('asks as soon as the screen with the prices opens', async () => {
    await usePremium.getState().load();
    usePremium.getState().connect();
    expect(mockConfigure).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['has Premium', 'entitlement', premium],
    ['had Premium before', 'hadPremium', true],
    ['started a purchase that was still being processed', 'purchaseStarted', true],
  ])('asks for someone who %s', async (_, key, value) => {
    mockSettings.set(key, value);
    await usePremium.getState().load();
    expect(mockConfigure).toHaveBeenCalledTimes(1);
  });
});
