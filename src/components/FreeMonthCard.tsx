import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tr } from '@/i18n';
import { formatDay } from '@/lib/format';
import { usePremium } from '@/store/premium';
import { space, useTheme } from '@/theme';
import { Turtle } from '@/turtle';

import { GlassButton } from './Buttons';
import GlassCard from './GlassCard';

/**
 * Once, at the start of the free month (Geoff, 2026-12-29): that he guards all
 * of them, until when, and what stays free after it. It sells nothing, and one
 * tap puts it away for good.
 */
export default function FreeMonthCard({ apps, until }: { apps: number; until: number }) {
  const { c, t } = useTheme();
  const seen = usePremium((s) => s.seeMonth);
  return (
    <GlassCard style={{ gap: space.md, backgroundColor: c.goldTint, borderColor: c.goldBorder }}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text accessibilityRole="header" style={[t.heading, { color: c.textPrimary }]}>{tr('All {n} apps, free until {date}', { n: apps, date: formatDay(until) })}</Text>
          <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>{tr('No payment details, and nothing starts by itself. After that, one app of your choice stays free.')}</Text>
        </View>
        <Turtle pose="guard" height={84} skin="gold" move="idle" />
      </View>
      <GlassButton label={tr('Got it')} onPress={() => void seen()} />
    </GlassCard>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.md } });
