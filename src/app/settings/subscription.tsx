import React, { useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';

import { GlassCard, GlassButton, NotificationsNotice, PrimaryButton, SettingsScreen, TextButton } from '@/components';
import { BILLING_ENABLED, PLAY_SUBSCRIPTIONS_URL, PREMIUM_PREVIEW } from '@/config/billing';
import { FEATURES } from '@/config/features';
import { tr } from '@/i18n';
import { restoreMessage } from '@/lib/billingErrors';
import { formatDay } from '@/lib/format';
import { FREE_APPS } from '@/lib/premium';
import { restore } from '@/services/billing';
import { usePremium } from '@/store/premium';
import { useUsage } from '@/store/usage';
import { space, useTheme } from '@/theme';

/** Settings → Premium: what you have, what comes after it, and how to change or cancel it. */
export default function Subscription() {
  const { c, t } = useTheme();
  const { entitlement, entitled, plan, freeUntil, apply } = usePremium();
  const chosen = useUsage((s) => s.apps.filter((a) => a.selected && a.category !== 'ai').length);
  const [note, setNote] = useState('');

  const paidUntil = formatDay(entitlement.expiresAt ?? 0);
  const status = !BILLING_ENABLED
    ? { title: tr('Everything is included'), text: tr('This version has no paid parts.') }
    : freeUntil !== null
      ? { title: tr('Free until {date}', { date: formatDay(freeUntil) }), text: tr('He guards all your apps. After that, one app of your choice stays free. Do nothing, and you pay nothing.') }
      : plan === 'lifetime'
        ? { title: tr('Paid once'), text: tr('He guards all your apps, and nothing renews.') }
        : plan === 'monthly'
          ? {
              title: tr('Monthly plan'),
              text: entitlement.willRenew
                ? tr('Renews on {date}.', { date: paidUntil })
                : tr('Canceled. Premium stays until {date}; after that you keep the free version.', { date: paidUntil }),
            }
          : plan === 'other'
            ? { title: 'Premium', text: tr('Everything included') }
            : {
                title: tr('Free'),
                text: FEATURES.ai
                  ? tr('Everything Protecturtle does, for one app, and Think first. Free for good.')
                  : tr('Everything Protecturtle does, for one app. Free for good.'),
              };

  async function onRestore() {
    setNote('');
    usePremium.getState().connect();
    const outcome = await restore();
    if (outcome.kind === 'restored') await apply(outcome.entitlement);
    setNote(restoreMessage(outcome.kind));
  }

  return (
    <SettingsScreen backLabel={tr('More')} title={tr('Premium')} subtitle={tr('Payments go through Google Play. Your usage data never leaves your phone.')}>
      <GlassCard style={[styles.card, entitled ? { backgroundColor: c.goldTint, borderColor: c.goldBorder } : null]}>
        <Text style={[t.bodyMedium, { fontSize: 15, color: entitled ? c.goldText : c.textSecondary }]}>{tr('What you have now')}</Text>
        <Text style={[t.title, { color: c.textPrimary }]}>{status.title}</Text>
        <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>{status.text}</Text>
        {PREMIUM_PREVIEW ? <Text style={[t.caption, { color: c.textSecondary }]}>{tr('Test version: nothing is ever charged.')}</Text> : null}
      </GlassCard>
      {freeUntil !== null && chosen > FREE_APPS ? <NotificationsNotice text={tr('Allow them, and you hear it two days before your free month ends.')} /> : null}

      {/* In the free month the prices are there for who asks, not in the way. */}
      {!entitled ? <PrimaryButton label={tr('See Premium')} onPress={() => router.push('/paywall')} /> : freeUntil !== null ? <GlassButton label={tr('See the prices')} onPress={() => router.push('/paywall')} /> : null}
      {plan === 'monthly' ? (
        <>
          <GlassButton label={tr('Manage or cancel in Google Play')} onPress={() => void Linking.openURL(PLAY_SUBSCRIPTIONS_URL)} />
          <GlassButton label={tr('Rather pay once?')} onPress={() => router.push('/paywall')} />
        </>
      ) : null}
      <GlassButton label={tr('What Protecturtle brings you')} onPress={() => router.push('/value')} />
      <TextButton label={tr('Restore purchases')} onPress={() => void onRestore()} />
      {note ? <Text accessibilityRole="alert" style={[t.caption, { textAlign: 'center', color: c.textSecondary }]}>{note}</Text> : null}

      {plan === 'lifetime' ? null : (
        <Text style={[t.caption, { color: c.textMuted }]}>
          {tr('Without Premium, one app of your choice keeps everything and the others open without a shield. Your agreement, your turtle and your shells always stay.')}
        </Text>
      )}
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.xs },
});
