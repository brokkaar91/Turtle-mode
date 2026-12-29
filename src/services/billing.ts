import { Platform } from 'react-native';
import Purchases, { PACKAGE_TYPE, type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

import { BILLING_ENABLED, ENTITLEMENT_ID, OFFERING_DEFAULT, PLAN_AMOUNTS, PLAN_ORDER, REVENUECAT_ANDROID_KEY, euro, type PlanKind } from '@/config/billing';
import { tr } from '@/i18n';
import { purchaseFailure, type PurchaseFailure, type RestoreOutcome } from '@/lib/billingErrors';
import { FREE_ENTITLEMENT, type Entitlement } from '@/lib/premium';

/**
 * The only code that talks to the store (RevenueCat on top of Google Play
 * Billing). Purchases are the only network traffic
 * (CLAUDE.md rule 1): RevenueCat gets an anonymous id and what was bought —
 * never usage data. Device identifiers are not collected.
 */

export type Plan = {
  kind: PlanKind;
  price: string;
  /** The same price as a number, in the buyer's currency. */
  amount: number;
  /** Null when the store is not reachable; the paywall then shows fallback prices. */
  pkg: PurchasesPackage | null;
};

export type PurchaseOutcome = { ok: true; entitlement: Entitlement } | PurchaseFailure;

let configured = false;

/** True when purchases can work in this build and on this platform. */
export function billingAvailable(): boolean {
  return BILLING_ENABLED && Platform.OS === 'android' && REVENUECAT_ANDROID_KEY.length > 0;
}

/** Start the SDK once, and hear about renewals, expiries and refunds. */
export function configureBilling(onChange: (e: Entitlement) => void): void {
  if (!billingAvailable() || configured) return;
  Purchases.configure({
    apiKey: REVENUECAT_ANDROID_KEY,
    automaticDeviceIdentifierCollectionEnabled: false,
    diagnosticsEnabled: false,
  });
  configured = true;
  Purchases.addCustomerInfoUpdateListener((info) => onChange(toEntitlement(info)));
}

export function toEntitlement(info: CustomerInfo, now = Date.now()): Entitlement {
  const e = info.entitlements.active[ENTITLEMENT_ID];
  if (!e) return { ...FREE_ENTITLEMENT, checkedAt: now };
  const expiresAt = e.expirationDateMillis ?? null;
  return {
    active: true,
    kind: expiresAt === null ? 'lifetime' : 'subscription',
    expiresAt,
    willRenew: e.willRenew,
    productId: e.productIdentifier,
    checkedAt: now,
    purchasedAt: e.originalPurchaseDateMillis ?? null,
  };
}

/** The current entitlement, or null when the store cannot be reached. */
export async function fetchEntitlement(): Promise<Entitlement | null> {
  if (!configured) return null;
  try {
    return toEntitlement(await Purchases.getCustomerInfo());
  } catch {
    return null;
  }
}

/** Anything else in the offering is not for sale here. */
function kindOf(pkg: PurchasesPackage): PlanKind | null {
  if (pkg.packageType === PACKAGE_TYPE.LIFETIME) return 'lifetime';
  if (pkg.packageType === PACKAGE_TYPE.MONTHLY) return 'monthly';
  return null;
}

/** The listed prices, for when Google Play cannot be asked. */
export function fallbackPlans(): Plan[] {
  return PLAN_ORDER.map((kind) => ({ kind, price: euro(PLAN_AMOUNTS[kind]), amount: PLAN_AMOUNTS[kind], pkg: null }));
}

export async function fetchPlans(): Promise<Plan[] | null> {
  if (!configured) return null;
  try {
    const offerings = await Purchases.getOfferings();
    const offering = offerings.all[OFFERING_DEFAULT] ?? offerings.current;
    if (!offering) return null;
    return offering.availablePackages
      .map((pkg): Plan | null => {
        const kind = kindOf(pkg);
        return kind && { kind, price: pkg.product.priceString, amount: pkg.product.price, pkg };
      })
      .filter((p): p is Plan => p !== null)
      .sort((a, b) => PLAN_ORDER.indexOf(a.kind) - PLAN_ORDER.indexOf(b.kind));
  } catch {
    return null;
  }
}

/**
 * Buy a plan. Google Play cannot turn a subscription into one payment, so the
 * price screen offers that only once the monthly plan is canceled: nobody pays
 * twice (src/app/paywall.tsx).
 */
export async function purchase(plan: Plan): Promise<PurchaseOutcome> {
  if (!plan.pkg) return { ok: false, cancelled: false, pending: false, restore: false, message: tr('Purchases are not available in this version.') };
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
    const entitlement = toEntitlement(customerInfo);
    if (!entitlement.active) {
      return { ok: false, cancelled: false, pending: false, restore: true, message: tr('The purchase went through, but Premium is not active yet. Try Restore.') };
    }
    return { ok: true, entitlement };
  } catch (e: unknown) {
    // Cancelled: quiet. Pending: Premium arrives later through the CustomerInfo
    // listener set up in configureBilling. Already owned: offer Restore.
    return purchaseFailure(e as { code?: string; userCancelled?: boolean | null });
  }
}

/**
 * Bring back a purchase made before, on this phone or another one: restored,
 * nothing found, or Google Play could not be reached.
 */
export async function restore(): Promise<RestoreOutcome<Entitlement>> {
  if (!configured) return { kind: 'unavailable' };
  try {
    const entitlement = toEntitlement(await Purchases.restorePurchases());
    return entitlement.active ? { kind: 'restored', entitlement } : { kind: 'none' };
  } catch {
    return { kind: 'error' };
  }
}
