import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import {
  AppIcon,
  GlassButton,
  Icon,
  PauseLayout,
  PrimaryButton,
  StandingTurtle,
  TalkSheet,
  TextButton,
  ThingTile,
  guardDate,
} from '@/components';
import { tr } from '@/i18n';
import { useTurtleName } from '@/game/store';
import type { SiteCategory } from '@/lib/siteCategories';
import { settle } from '@/lib/siteGuard';
import { leavePause, leavePauseTo } from '@/services/foregroundWatcher';
import { useSiteGuard } from '@/store/siteGuard';
import { space, useTheme } from '@/theme';

/**
 * A gambling or 18+ site, the deep holes of the beach (src/holes/DeepHoles.tsx).
 * The turtle sits on it with a lock, and stays: they closed these on purpose. The
 * ways out are the friend's key, asking him to get up (24 hours while locked), or,
 * without a lock, the switch at the rabbit holes. Someone to talk to is always
 * here. Nothing on this screen says what kind of site it was: somebody may be
 * looking along. And nothing of it is kept, so there are no shells for it either.
 */
export default function SiteBlockedScreen() {
  const { c, t } = useTheme();
  const params = useLocalSearchParams<{ package?: string; category?: string; demo?: string }>();
  const category: SiteCategory = params.category === 'adult' ? 'adult' : 'gambling';
  const turtle = useTurtleName();
  const stored = useSiteGuard((s) => s.guard);
  const loaded = useSiteGuard((s) => s.loaded);
  const [talk, setTalk] = useState(false);
  useEffect(() => {
    if (!loaded) void useSiteGuard.getState().load();
  }, [loaded]);
  const guard = settle(stored, Date.now());
  const lock = guard.lock;
  const friend = guard.key?.friend ?? null;

  const leave = useCallback(async (to: 'home' | 'tab' = 'home') => {
    if (params.demo) return router.back();
    await leavePause(to);
  }, [params.demo]);

  // Back means "leave this site", never "open it".
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      void leave();
      return true;
    });
    return () => sub.remove();
  }, [leave]);

  const sub = lock
    ? lock.until
      ? friend
        ? tr('Locked until {date}. {name} has your key.', { date: guardDate(lock.until), name: friend })
        : tr('Locked until {date}. You arranged that yourself, at a good moment.', { date: guardDate(lock.until) })
      : friend
        ? tr('Locked for good. {name} has your key.', { name: friend })
        : tr('Locked for good. You arranged that yourself, at a good moment.')
    : tr('And he stays put for as long as this hole is closed.');

  return (
    <>
      <PauseLayout
        icon={<AppIcon packageName={params.package ?? ''} label="" size={40} site />}
        name={tr('Website')}
        tone="coral"
        tag={tr('Closed')}
        title={tr('{turtle} is sitting on it.', { turtle })}
        sub={sub}
        turtle={<StandingTurtle pose="sit" tone="coral" thing={lock ? 'lock' : null} at="hole" />}
        actions={
          <>
            <PrimaryButton label={tr('Do something else')} onPress={() => void leave()} />
            {lock && friend ? <GlassButton label={tr('Ask {name} for the key', { name: friend })} onPress={() => router.push('/pause/site-key')} /> : null}
            <View style={styles.links}>
              <TextButton label={tr('New tab')} accessibilityHint={tr('Your browser goes on without this site')} onPress={() => void leave('tab')} style={styles.link} />
              {!lock ? (
                <TextButton label={tr('To my rabbit holes')} onPress={() => (params.demo ? router.back() : leavePauseTo('/settings/sites'))} style={styles.link} />
              ) : !friend ? (
                <TextButton label={tr('Ask him to get up · takes 24 hours')} onPress={() => router.push('/pause/site-key')} style={styles.link} />
              ) : null}
            </View>
          </>
        }
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => setTalk(true)}
          style={({ pressed }) => [styles.talk, { borderColor: c.glassBorder, backgroundColor: c.glass, opacity: pressed ? 0.85 : 1 }]}
        >
          <ThingTile name="heart" tone="coral" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[t.bodyMedium, { color: c.textPrimary }]}>{tr('Talk to someone')}</Text>
            <Text style={[t.caption, { color: c.textMuted }]}>{tr('Free and anonymous, by chat or phone')}</Text>
          </View>
          <Icon name="chev" size={16} color={c.textMuted} />
        </Pressable>
      </PauseLayout>
      <TalkSheet visible={talk} onClose={() => setTalk(false)} category={category} />
    </>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-evenly', minHeight: 48 },
  link: { flexShrink: 1, paddingHorizontal: 8 },
  talk: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, padding: space.md, borderRadius: 22, borderWidth: 2, borderBottomWidth: 4 },
});
