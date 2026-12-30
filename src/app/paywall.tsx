import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, GlassButton, Icon, PrimaryButton, ScreenBackground, TextButton } from '@/components';
import { PLAN_ORDER, PLAY_SUBSCRIPTIONS_URL, PREMIUM_PREVIEW, type PlanKind } from '@/config/billing';
import { monthsCheaper, type OwnedPlan } from '@/lib/billingPlans';
import { appName } from '@/lib/appName';
import { setSetting } from '@/db/repositories';
import { formatDay, formatMinutes } from '@/lib/format';
import { activeApps } from '@/lib/premium';
import { fallbackPlans, fetchPlans, purchase, restore, type Plan } from '@/services/billing';
import { restoreMessage } from '@/lib/billingErrors';
import { pretend, usePremium } from '@/store/premium';
import { useSettings } from '@/store/settings';
import { useUsage } from '@/store/usage';
import { MIN_TOUCH, space, useTheme } from '@/theme';
import { tr, trCount } from '@/i18n';
import { Turtle } from '@/turtle';

/** What the button does, with the price in it. */
function payLabel({ kind, price }: Pick<Plan, 'kind' | 'price'>): string {
  return kind === 'lifetime' ? tr('Pay {price} once', { price }) : tr('Pay {price} a month', { price });
}

/**
 * The prices (Geoff, 2026-12-29): paying once, chosen already, or per month, and
 * after the free month also one app for nothing, in the same list. It opens
 * only when someone asks for it; in the free month it says that waiting costs
 * nothing. It never hides the way out, never counts down, and what is paid, and
 * when, sits right above the button that starts it.
 */
export default function Paywall() {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const narrow = width < 350;
  // On a low screen both prices come before the turtle.
  const low = height < 700;
  // Whoever has Premium sees no list of plans to buy again (Geoff, 2026-12-19).
  const { available, apply, plan: owned, freeUntil } = usePremium();
  const baseline = useSettings((s) => s.baseline);
  const freeApp = useSettings((s) => s.freeApp);
  // Someone under 18 needs their parents for a purchase (src/data/legal.json).
  const minor = useSettings((s) => s.age) < 18;
  const apps = useUsage((s) => s.apps);

  const [plans, setPlans] = useState<Plan[]>(fallbackPlans);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(available);
  const [choice, setChoice] = useState<PlanKind | 'free'>(PLAN_ORDER[0]!);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [offerRestore, setOfferRestore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(available);
    setError('');
    void (async () => {
      if (available) usePremium.getState().connect();
      const fetched = available ? await fetchPlans() : null;
      if (cancelled) return;
      setPlans(fetched && fetched.length > 0 ? fetched : fallbackPlans());
      setLive(!!fetched && fetched.length > 0);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [available]);

  const plan = plans.find((p) => p.kind === choice) ?? plans[0]!;
  const once = plans.find((p) => p.kind === 'lifetime');
  const monthly = plans.find((p) => p.kind === 'monthly');
  const months = once && monthly ? monthsCheaper(once.amount, monthly.amount) : null;

  // The person's own apps: which one stays free, and what the others took of a day.
  const own = useMemo(() => {
    const before = baseline?.perAppDailyMinutes ?? {};
    const free = activeApps(apps, false, before, freeApp);
    return apps
      .filter((a) => a.selected && a.category !== 'ai')
      .map((a) => ({ pkg: a.package, label: appName(a.package, a.label), usual: Math.round(before[a.package] ?? 0), free: free.has(a.package) }))
      .sort((a, b) => Number(b.free) - Number(a.free) || b.usual - a.usual);
  }, [apps, baseline, freeApp]);
  const free = own.find((a) => a.free);
  const resting = own.filter((a) => !a.free);
  const openDaily = resting.reduce((sum, a) => sum + a.usual, 0);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/today');
  }

  /** "The free version" is an answer, so the card on Today that asks the same is gone with it. */
  async function stayFree() {
    if (free && freeApp === null) await useSettings.getState().setFreeApp(free.pkg);
    close();
  }

  async function buy(p: Plan) {
    setError('');
    setOfferRestore(false);
    if (PREMIUM_PREVIEW) {
      await pretend(p.kind);
      close();
      Alert.alert(tr('Premium is on'), tr('Test version: nothing is ever charged.'));
      return;
    }
    if (!live) {
      setError(tr('Purchases are not available in this version yet. You can keep using the free version.'));
      return;
    }
    setBusy(true);
    // The answer can come after the app was closed: then the next start asks for it (src/store/premium.ts).
    await setSetting('purchaseStarted', true);
    const outcome = await purchase(p);
    setBusy(false);
    if (!outcome.ok) {
      if (outcome.cancelled) await setSetting('purchaseStarted', false);
      else setError(outcome.message);
      setOfferRestore(outcome.restore);
      return;
    }
    await apply(outcome.entitlement);
    // Back to where Premium was wanted, with one plain confirmation.
    close();
    Alert.alert(tr('Premium is on'), p.kind === 'lifetime' ? tr('He guards all your apps, and nothing renews.') : tr('He guards all your apps. Cancel anytime in Google Play.'));
  }

  async function onRestore() {
    setError('');
    setOfferRestore(false);
    setBusy(true);
    const outcome = await restore();
    setBusy(false);
    if (outcome.kind === 'restored') {
      await apply(outcome.entitlement);
      close();
    } else {
      setError(restoreMessage(outcome.kind));
    }
  }

  if (owned) return <OnPremium owned={owned} once={once ?? null} busy={busy} error={error} onBuy={(p) => void buy(p)} onClose={close} />;

  return (
    <ScreenBackground high>
      <ScrollView
        style={{ marginTop: insets.top }}
        contentContainerStyle={[styles.content, { paddingTop: space.md, paddingBottom: space.lg }]}
      >
        {/* The label next to the cross, not under it: that is what brings the button into view on a normal phone. */}
        <View style={styles.topBar}>
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <View style={[styles.label, { backgroundColor: c.goldTint, borderColor: c.goldBorder }]}>
              <Text style={[t.button, { fontSize: 15, lineHeight: 20, color: c.goldText }]}>Premium</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Close')} onPress={close} hitSlop={8} style={[styles.close, { borderColor: c.glassBorder, backgroundColor: c.glass }]}>
            <Icon name="close" size={18} color={c.textPrimary} strokeWidth={2.6} />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={[styles.head, { flex: 1 }]}>
            <Text accessibilityRole="header" style={[t.display, narrow && { fontSize: 27, lineHeight: 33 }, { color: c.textPrimary }]}>
              {freeUntil !== null ? tr('Free until {date}', { date: formatDay(freeUntil) }) : tr('A guard for all your apps?')}
            </Text>
            <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>
              {freeUntil !== null
                ? tr('He already guards all your apps, for nothing. After that, one app of your choice stays free. Buying sooner gives you nothing extra.')
                : openDaily >= 5
                  ? resting.length === 1
                    ? tr('{app} still opens without a shield. That was {time} a day.', { app: resting[0]!.label, time: formatMinutes(openDaily) })
                    : tr('Your other apps still open without a shield. Together that was {time} a day.', { time: formatMinutes(openDaily) })
                  : tr('One app is free, for good. With Premium he guards them all.')}
            </Text>
          </View>
          {low ? null : <Turtle pose="guard" height={narrow ? 104 : 136} skin="gold" move="idle" />}
        </View>

        {freeUntil !== null ? <Text accessibilityRole="header" style={[t.heading, { color: c.textPrimary }]}>{tr('And all your apps after that?')}</Text> : null}
        <View accessibilityRole="radiogroup" style={styles.plans}>
          {loading ? <ActivityIndicator color={c.accent} /> : null}
          {plans.map((p) => (
            <Choice key={p.kind} name={p.kind === 'lifetime' ? tr('Pay once') : tr('Per month')} sub={underPlan(p.kind, months)} price={p.price} chosen={p.kind === choice} onPress={() => setChoice(p.kind)} />
          ))}
          {freeUntil === null ? (
            <Choice name={tr('Free')} sub={free ? tr('Only {app}', { app: free.label }) : tr('1 app')} chosen={choice === 'free'} onPress={() => setChoice('free')}>
              {free ? <AppIcon packageName={free.pkg} label={free.label} size={40} /> : null}
            </Choice>
          ) : null}
        </View>
        {freeUntil === null ? <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>{tr('You always get the rest: every rule, the race and all prizes.')}</Text> : null}

        <View style={styles.links}>
          <Text accessibilityRole="button" onPress={() => void onRestore()} style={[t.caption, styles.link, { color: c.link }]}>
            {tr('Restore purchases')}
          </Text>
        </View>
        <Text style={[t.caption, styles.center, { fontSize: 12, color: c.textMuted }]}>
          {tr('Payments go through Google Play. Your usage data never leaves your phone.')}
        </Text>
      </ScrollView>

      {/* Outside the part that scrolls: what it starts, what it costs, and the way without paying are always in view. */}
      <View style={[styles.footer, { backgroundColor: c.bg, borderTopColor: c.hairline, paddingBottom: insets.bottom + space.sm }]}>
        {error ? <Text accessibilityRole="alert" style={[t.caption, styles.center, { color: c.amber }]}>{error}</Text> : null}
        {error && offerRestore ? <GlassButton label={tr('Restore purchases')} onPress={() => void onRestore()} /> : null}
        {choice === 'free' ? (
          <>
            <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>{tr('You pay nothing, now or later. Want all your apps after all? You can switch to Premium anytime.')}</Text>
            <PrimaryButton label={tr('Continue with the free version')} onPress={() => void stayFree()} />
          </>
        ) : (
          <>
            <View>
              <Pay when={tr('Today')} what={plan.price} />
              <Pay when={tr('After that')} what={plan.kind === 'lifetime' ? tr('Nothing') : tr('{price}, every month', { price: plan.price })} />
            </View>
            {minor ? <Text style={[t.bodyMedium, styles.center, { fontSize: 15, lineHeight: 20, color: c.textPrimary }]}>{tr('Under 18? Ask your parents first.')}</Text> : null}
            <PrimaryButton label={busy ? tr('One moment…') : payLabel(plan)} disabled={busy} onPress={() => void buy(plan)} />
            <Text style={[t.caption, styles.center, { color: c.textSecondary }]}>
              {PREMIUM_PREVIEW ? tr('Test version: nothing is ever charged.') : plan.kind === 'lifetime' ? tr('You pay through Google Play.') : tr('Renews automatically. Cancel anytime in Google Play.')}
            </Text>
            {freeUntil !== null ? <TextButton label={tr('Not now')} onPress={close} style={styles.free} /> : <TextButton label={tr('Continue with the free version')} onPress={() => void stayFree()} style={styles.free} />}
          </>
        )}
      </View>
    </ScreenBackground>
  );
}

/** What is paid, and when. */
function Pay({ when, what }: { when: string; what: string }) {
  const { c, t } = useTheme();
  return (
    <View accessible style={styles.payRow}>
      <Text style={[t.body, { fontSize: 15, lineHeight: 22, color: c.textSecondary }]}>{when}</Text>
      <Text style={[t.heading, { fontSize: 16, lineHeight: 22, color: c.textPrimary }]}>{what}</Text>
    </View>
  );
}

/** Under the name of a plan. `months`: for so many months, paying per month costs less than paying once. */
function underPlan(kind: PlanKind, months: number | null): string {
  if (kind === 'lifetime') return tr('No subscription');
  return months === null ? tr('Cancel anytime') : trCount(months, 'Longer than a month? Then pay once.', 'Longer than {n} months? Then pay once.');
}

/** One line of the list: a way to pay, or one app for nothing. */
function Choice({ name, sub, price, chosen, onPress, children }: { name: string; sub: string; price?: string; chosen: boolean; onPress: () => void; children?: React.ReactNode }) {
  const { c, t } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      accessibilityLabel={price ? `${name}, ${price}. ${sub}` : `${name}. ${sub}`}
      onPress={onPress}
      style={[styles.plan, { borderColor: chosen ? c.ink : c.glassBorder, backgroundColor: chosen ? c.accentTint : c.glass }]}
    >
      <View style={[styles.radio, { borderColor: chosen ? c.ink : c.glassBorder, backgroundColor: chosen ? c.lime : 'transparent' }]}>
        {chosen ? <Icon name="check" size={14} color={c.textOnAccent} strokeWidth={3.4} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[t.heading, { color: c.textPrimary }]}>{name}</Text>
        <Text style={[t.caption, { color: c.textSecondary }]}>{sub}</Text>
      </View>
      {price ? <Text style={[t.title, styles.price, { color: c.textPrimary }]}>{price}</Text> : children}
    </Pressable>
  );
}

/**
 * For whoever has Premium: their plan, and a way to manage it. Paying once
 * instead of per month is offered only when the monthly plan no longer renews:
 * Google Play does not stop it by itself, and nobody should pay twice.
 */
function OnPremium({ owned, once, busy, error, onBuy, onClose }: { owned: OwnedPlan; once: Plan | null; busy: boolean; error: string; onBuy: (p: Plan) => void; onClose: () => void }) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const { willRenew: renews, expiresAt } = usePremium((s) => s.entitlement);
  const what =
    owned === 'lifetime'
      ? tr('He guards all your apps, and nothing renews.')
      : owned !== 'monthly'
        ? tr('Everything included')
        : renews
          ? tr('He guards all your apps. You pay per month.')
          : tr('He guards all your apps until {date}.', { date: formatDay(expiresAt ?? 0) });
  return (
    <ScreenBackground>
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={[styles.content, { paddingTop: space.xl, paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.head}>
          <Turtle pose="trophy" height={150} skin="gold" move="hop" style={{ alignSelf: 'center' }} />
          <Text accessibilityRole="header" style={[t.display, { color: c.textPrimary }]}>{tr('You’re on Premium')}</Text>
          <Text style={[t.body, { color: c.textSecondary }]}>{what}</Text>
        </View>
        {owned === 'monthly' && once ? (
          <View style={styles.rather}>
            <Text style={[t.heading, { color: c.textPrimary }]}>{tr('Rather pay once?')}</Text>
            <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>
              {renews
                ? tr('Then it is {price}, and never again. Cancel your monthly plan in Google Play first, or you would pay twice. After that, come back here.', { price: once.price })
                : tr('Then it is {price}, and never again. Your monthly plan is canceled, so you don’t pay twice.', { price: once.price })}
            </Text>
            {renews ? null : <PrimaryButton label={busy ? tr('One moment…') : payLabel(once)} disabled={busy} onPress={() => onBuy(once)} />}
          </View>
        ) : null}
        {error ? <Text accessibilityRole="alert" style={[t.caption, styles.center, { color: c.amber }]}>{error}</Text> : null}
        {owned === 'monthly' ? <GlassButton label={tr('Manage or cancel in Google Play')} onPress={() => void Linking.openURL(PLAY_SUBSCRIPTIONS_URL)} /> : null}
        <TextButton label={tr('Close')} onPress={onClose} />
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: space.lg, gap: space.base },
  footer: { borderTopWidth: 2, paddingHorizontal: space.lg, paddingTop: space.md, gap: 6 },
  free: { minHeight: MIN_TOUCH },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.md },
  label: { borderRadius: 16, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 5 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: -space.sm },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, borderWidth: 2, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' },
  head: { gap: space.sm },
  rather: { gap: space.md },
  plans: { gap: space.sm },
  plan: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.base, paddingVertical: space.sm, borderRadius: 22, borderWidth: 2, borderBottomWidth: 4 },
  price: { fontSize: 22, lineHeight: 28 },
  payRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: space.md },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: space.lg },
  link: { minHeight: MIN_TOUCH, textAlignVertical: 'center', paddingTop: 14 },
});
