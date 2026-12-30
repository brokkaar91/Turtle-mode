import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppIcon, BreathingTurtle, EmergencyOpen, PauseLayout, PrimaryButton, ScreenBackground, TextButton } from '@/components';
import WalkedAway from '@/game/WalkedAway';
import { SHELLS } from '@/game/rules';
import { useGame, useTurtleName } from '@/game/store';
import { GRACE_WINDOW_MIN } from '@/config/constants';
import { leavePause, openInEmergency } from '@/services/foregroundWatcher';
import { usePause } from '@/store/pause';
import { tr } from '@/i18n';

const DEMO = { packageName: 'com.android.chrome', appLabel: 'reddit.com', shape: { loops: 1 }, id: 0 };

/**
 * A rabbit hole they closed (src/holes): the turtle sits on it, and Hugo the hare
 * is still in there. "Open anyway" gives ten minutes, for this site only. "New
 * tab" goes on in the browser without it; else the site is still there the next
 * time the browser opens, and so is he.
 */
export default function SiteShield() {
  const demo = useLocalSearchParams<{ demo?: string }>().demo === '1';
  const turtle = useTurtleName();
  const stored = usePause((s) => s.active);
  const resolve = usePause((s) => s.resolve);
  const active = demo ? DEMO : stored;
  const [waited, setWaited] = useState(false);
  const [away, setAway] = useState(false);

  const close = useCallback(async (to: 'home' | 'tab' = 'home') => {
    if (demo) return router.back();
    await resolve('let-go');
    await leavePause(to);
  }, [demo, resolve]);
  // Back never opens the site: it does the same as closing it.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      void close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  if (away) return <WalkedAway instead={null} earns={(useGame.getState().today?.walked ?? 0) < SHELLS.mostWalked} onDone={() => void close()} />;
  // Only for the moment between the choice being recorded and the screen closing.
  if (!active) return <ScreenBackground>{null}</ScreenBackground>;
  const site = active.appLabel;

  async function open() {
    if (demo) return router.back();
    await resolve('opened');
    await leavePause('app');
  }
  async function openNow() {
    if (demo) return router.back();
    if (await openInEmergency(active!.packageName, new Date(), true)) await open();
  }

  return (
    <PauseLayout
      icon={<AppIcon packageName={active.packageName} label={site} size={40} site />}
      name={site}
      emergency={<EmergencyOpen label={site} preview={demo} onConfirm={() => void openNow()} />}
      tone="gold"
      tag={tr('Rabbit hole, closed')}
      title={tr('{turtle} is sitting on it.', { turtle })}
      sub={tr('And Hugo is still in there.')}
      turtle={<BreathingTurtle key={active.id} seconds={Math.max(1, active.shape.loops) * 8} onDone={() => setWaited(true)} pose="sit" tone="gold" at="hare" />}
      actions={
        <>
          <PrimaryButton label={tr('Do something else')} onPress={() => setAway(true)} />
          <View style={styles.links}>
            <TextButton label={tr('Open anyway · {minutes} min', { minutes: GRACE_WINDOW_MIN })} disabled={!waited} onPress={() => void open()} style={{ ...styles.link, opacity: waited ? 1 : 0.4 }} />
            <TextButton label={tr('New tab')} accessibilityHint={tr('Your browser goes on without this site')} onPress={() => void close('tab')} style={styles.link} />
          </View>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-evenly', minHeight: 48 },
  link: { flexShrink: 1, paddingHorizontal: 8 },
});
