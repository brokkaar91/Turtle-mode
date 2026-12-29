import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { GlassCard, ListRow } from '@/components';
import { useExample } from '@/game/example';
import { tr } from '@/i18n';
import { formatDay } from '@/lib/format';
import { startDayOver } from '@/services/deal';
import { pretend, usePremium } from '@/store/premium';
import { space } from '@/theme';

/**
 * Only in the test app, never in a store file (scripts/check-premium-flag.py):
 * what would otherwise mean waiting for tomorrow, for half past ten, for weeks,
 * or for the end of the free month.
 */
export default function TestCard() {
  const { entitled, freeUntil } = usePremium();
  const [fresh, setFresh] = useState(false);
  const example = useExample();
  return (
    <GlassCard padded={false} style={styles.card}>
      <ListRow first icon="shield" title={tr('Test: see every shield')} detail={tr('Without waiting until it is late')} onPress={() => router.push('/shields')} />
      <ListRow
        icon="cal"
        title={tr('Test: a new day')}
        detail={fresh ? tr('Done: all your minutes are back') : tr('Your minutes and the emergency button come back')}
        onPress={() => void startDayOver().then(() => setFresh(true))}
      />
      <ListRow
        icon="bars"
        title={tr('Test: five weeks later')}
        detail={example.on ? tr('On: look at Today, Race and Week. Nothing is saved') : tr('See your race, your prizes and your month')}
        toggle={{ value: example.on, onChange: example.turn }}
      />
      <ListRow
        icon="gear"
        title={tr('Test: the free month is over')}
        detail={!entitled ? tr('On: one app is guarded, the others rest') : freeUntil === null ? tr('Off: you have Premium, and paid nothing') : tr('Off: everything is free until {date}', { date: formatDay(freeUntil) })}
        toggle={{ value: !entitled, onChange: (over) => void pretend(over ? 'after' : 'month') }}
      />
    </GlassCard>
  );
}

const styles = StyleSheet.create({ card: { paddingHorizontal: space.md } });
