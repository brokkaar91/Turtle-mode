import { FREE_ENTITLEMENT, type Entitlement } from '@/lib/premium';
import { usePremium } from '@/store/premium';

const mockSettings = new Map<string, unknown>();
const mockConfigure = jest.fn();
const mockFetch = jest.fn(() => Promise.resolve(null));
jest.mock('expo-router', () => ({ router: { push: () => undefined } }));
jest.mock('@/config/billing', () => ({ BILLING_ENABLED: true, PREMIUM_PREVIEW: false }));
jest.mock('@/db/repositories', () => ({
  getSetting: (key: string, fallback: unknown) => Promise.resolve(mockSettings.has(key) ? mockSettings.get(key) : fallback),
  setSetting: (key: string, value: unknown) => Promise.resolve(void mockSettings.set(key, value)),
}));
jest.mock('@/services/billing', () => ({
  billingAvailable: () => true,
  configureBilling: (listener: unknown) => mockConfigure(listener),
  fetchEntitlement: () => mockFetch(),
}));

const premium: Entitlement = { ...FREE_ENTITLEMENT, active: true, kind: 'lifetime', productId: 'turtle_lifetime' };

beforeEach(() => {
  mockSettings.clear();
  mockConfigure.mockClear();
  mockFetch.mockClear();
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
