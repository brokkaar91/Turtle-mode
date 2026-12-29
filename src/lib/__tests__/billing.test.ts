import { configureBilling, fallbackPlans, fetchPlans, toEntitlement } from '@/services/billing';

const pkg = (packageType: string, price: number) => ({ packageType, product: { price, priceString: `€${price}` } });
let mockPackages: unknown[] = [];
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@/config/billing', () => ({ ...jest.requireActual('@/config/billing'), REVENUECAT_ANDROID_KEY: 'goog_test' }));
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  PACKAGE_TYPE: { LIFETIME: 'LIFETIME', MONTHLY: 'MONTHLY', ANNUAL: 'ANNUAL' },
  default: {
    configure: () => undefined,
    addCustomerInfoUpdateListener: () => undefined,
    getOfferings: async () => ({ all: { default: { availablePackages: mockPackages } }, current: null }),
  },
}));

const info = (active: Record<string, unknown>) => ({ entitlements: { active } }) as unknown as Parameters<typeof toEntitlement>[0];

describe('the plans on the price screen', () => {
  it('shows one payment first, whatever order RevenueCat keeps, and nothing we do not sell', async () => {
    configureBilling(() => undefined);
    mockPackages = [pkg('ANNUAL', 39.99), pkg('MONTHLY', 2.99), pkg('LIFETIME', 24.99)];
    expect((await fetchPlans())!.map((p) => [p.kind, p.price, p.amount])).toEqual([
      ['lifetime', '€24.99', 24.99],
      ['monthly', '€2.99', 2.99],
    ]);
  });

  it('has the listed prices without a connection', () => {
    expect(fallbackPlans()).toEqual([
      { kind: 'lifetime', price: '€24.99', amount: 24.99, pkg: null },
      { kind: 'monthly', price: '€2.99', amount: 2.99, pkg: null },
    ]);
  });
});

describe('what RevenueCat says was bought', () => {
  it('is one payment without an end, or a month that renews or not', () => {
    expect(toEntitlement(info({ premium: { productIdentifier: 'turtle_lifetime', expirationDateMillis: null, willRenew: false, originalPurchaseDateMillis: 5 } }), 9)).toEqual({
      active: true, kind: 'lifetime', expiresAt: null, willRenew: false, productId: 'turtle_lifetime', checkedAt: 9, purchasedAt: 5,
    });
    expect(toEntitlement(info({ premium: { productIdentifier: 'turtle_premium', expirationDateMillis: 70, willRenew: false, originalPurchaseDateMillis: 5 } }), 9)).toMatchObject({ active: true, kind: 'subscription', expiresAt: 70, willRenew: false });
    expect(toEntitlement(info({}), 9)).toMatchObject({ active: false, kind: 'free' });
  });
});
