import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { GlassCard, Icon, Part, PrimaryButton, TalkSheet, TextButton, ThingTile, guardDate } from '@/components';
import { WEBSITE } from '@/config/contact';
import { useTurtleName } from '@/game/store';
import { tr } from '@/i18n';
import type { SiteCategory } from '@/lib/siteCategories';
import { LOCK_DAYS, activeCategories, cancelOff, lockFor, offAt, requestOff, setCategory, settle } from '@/lib/siteGuard';
import { useSiteGuard } from '@/store/siteGuard';
import { space, useTheme } from '@/theme';

import { Beach } from './Beach';
import { Hole } from './Hole';

const DAY = 24 * 60 * 60 * 1000;

/**
 * The two deep holes: gambling and 18+ sites, a whole kind at once (PK4). A lock
 * can go on them, so that he stays put whatever you tap. The ways out of a lock
 * are a friend's key, and asking him to get up: that takes him 24 hours. And
 * there is always someone to talk to. Free.
 */
export function DeepHoles() {
  const { c, t } = useTheme();
  const turtle = useTurtleName();
  const stored = useSiteGuard((s) => s.guard);
  const loaded = useSiteGuard((s) => s.loaded);
  const save = useSiteGuard((s) => s.save);
  useEffect(() => {
    if (!loaded) void useSiteGuard.getState().load();
  }, [loaded]);
  const [days, setDays] = useState<number | null>(30);
  const [talk, setTalk] = useState(false);
  const guard = settle(stored, Date.now());
  const locked = guard.lock !== null;
  const anyOn = activeCategories(guard).length > 0;
  const upAt = offAt(guard);

  const staysPut = (until: number | null) => (until ? tr('{turtle} stays put until {date}', { turtle, date: guardDate(until) }) : tr('{turtle} stays put for good', { turtle }));
  /** Said before a lock goes on, and again when they run into it. */
  const waysOut = () =>
    guard.key
      ? tr('Two ways out: the key {name} keeps, or ask him to get up. That takes him 24 hours.', { name: guard.key.friend })
      : tr('One way out: ask him to get up. That takes him 24 hours.');

  function tap(category: SiteCategory) {
    const result = setCategory(guard, category, !guard[category], Date.now());
    if (!result.refused) return void save(result.guard);
    Alert.alert(staysPut(guard.lock?.until ?? null), waysOut());
  }

  function lock() {
    const until = days === null ? null : Date.now() + days * DAY;
    Alert.alert(tr('A lock on it?'), `${staysPut(until)}. ${waysOut()}`, [
      { text: tr('Not now'), style: 'cancel' },
      { text: tr('Lock it'), onPress: () => void save(lockFor(guard, days, Date.now())) },
    ]);
  }

  function askUp() {
    Alert.alert(tr('Ask {turtle} to get up?', { turtle }), tr('That takes him 24 hours. He is a turtle. Until then you can still change your mind.'), [
      { text: tr('Stay put'), style: 'cancel' },
      { text: tr('Get up'), onPress: () => void save(requestOff(guard, Date.now())) },
    ]);
  }

  const deep = (category: SiteCategory, name: string, label: string, text: string, art: (s: number) => React.ReactNode, size: number, phase: number) => (
    <View style={styles.deep}>
      <Hole size={size} name={name} label={label} closed={guard[category]} locked={locked && guard[category]} tile={art} phase={phase} onPress={() => tap(category)} />
      <Text style={[t.caption, { fontSize: 14, lineHeight: 19, textAlign: 'center', color: c.textPrimary }]}>{text}</Text>
    </View>
  );

  return (
    <>
      <Part title={tr('Two deep ones')} />
      <Beach columns={2} most={138}>
        {(size) => (
          <>
            {deep('gambling', tr('Gambling'), tr('Close gambling sites'), tr('Casinos, betting, opening cases. The house always wins. {turtle} carries his on his back.', { turtle }), (s) => (
              <View style={[styles.tile, { width: s, height: s, backgroundColor: c.gold }]}><Icon name="dice" size={s * 0.62} color={c.textOnAccent} strokeWidth={2.4} /></View>
            ), size, 1)}
            {deep('adult', '18+', tr('Close 18+ sites'), tr('We don’t ask. {turtle} doesn’t look, he just sits on it.', { turtle }), (s) => (
              <View style={[styles.tile, { width: s, height: s, backgroundColor: c.coral }]}><Text allowFontScaling={false} style={[t.heading, { fontSize: s * 0.42, lineHeight: s * 0.52, color: c.textOnAccent }]}>18+</Text></View>
            ), size, 3)}
          </>
        )}
      </Beach>

      {anyOn ? (
        <GlassCard style={styles.card}>
          <View style={styles.row}>
            <ThingTile name="lock" tone="gold" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text accessibilityRole="header" style={[t.heading, { color: c.textPrimary }]}>
                {!locked ? tr('A lock on it?') : guard.lock?.until ? tr('Locked until {date}.', { date: guardDate(guard.lock.until) }) : tr('Locked for good.')}
              </Text>
              <Text style={[t.caption, { fontSize: 14, lineHeight: 19, color: upAt ? c.amber : c.textSecondary }]}>
                {!locked
                  ? tr('Right now you’re sure. At two in the morning maybe not. With a lock on it, {turtle} stays put, whatever you tap.', { turtle })
                  : upAt
                    ? tr('{turtle} is getting up. Done on {date}.', { turtle, date: guardDate(upAt, true) })
                    : tr('{turtle} stays put, whatever you tap.', { turtle })}
              </Text>
            </View>
          </View>
          {locked ? (
            upAt ? (
              <TextButton label={tr('Stay put after all')} onPress={() => void save(cancelOff(guard))} />
            ) : (
              <TextButton label={tr('Ask him to get up · takes 24 hours')} onPress={askUp} />
            )
          ) : (
            <>
              <View style={styles.chips}>
                {[...LOCK_DAYS, null].map((d) => {
                  const on = d === days;
                  return (
                    <Pressable key={String(d)} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setDays(d)} style={[styles.chip, { borderColor: on ? c.ink : c.glassBorder, backgroundColor: on ? c.lime : c.glass }]}>
                      <Text numberOfLines={1} adjustsFontSizeToFit style={[t.button, { fontSize: 13, color: on ? c.textOnAccent : c.textPrimary }]}>{d === null ? tr('Always') : tr('{n} days', { n: d })}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <PrimaryButton label={days === null ? tr('Lock for good') : tr('Lock for {n} days', { n: days })} onPress={lock} />
            </>
          )}
        </GlassCard>
      ) : null}

      {anyOn ? (
        <GlassCard padded={false} style={styles.list}>
          <Row art={<ThingTile name="heart" tone="coral" />} title={tr('Talk to someone')} text={tr('Free and anonymous, by chat or phone')} onPress={() => setTalk(true)} />
          {/* The friend's key is made on a page of the website (src/config/contact.ts). */}
          {WEBSITE ? (
            <Row
              line
              art={<ThingTile name="key" tone="gold" />}
              title={guard.key ? tr('Key with {name}', { name: guard.key.friend }) : guard.pendingKey ? tr('Waiting for {name}’s lock code', { name: guard.pendingKey.friend }) : tr('Give a friend the key')}
              text={guard.key ? tr('Since {date}. Their key ends the lock.', { date: guardDate(guard.key.since) }) : guard.pendingKey ? tr('Type it in when it comes back') : tr('A friend, your sister, your roommate. You never see it.')}
              onPress={() => router.push('/settings/site-key')}
            />
          ) : null}
        </GlassCard>
      ) : null}

      <TalkSheet visible={talk} onClose={() => setTalk(false)} category={guard.gambling ? 'gambling' : guard.adult ? 'adult' : null} />
    </>
  );
}

/** One line of the help under them. */
function Row({ art, title, text, line = false, onPress }: { art: React.ReactNode; title: string; text: string; line?: boolean; onPress: () => void }) {
  const { c, t } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, styles.tall, line && { borderTopWidth: 2, borderTopColor: c.hairline }, { opacity: pressed ? 0.65 : 1 }]}>
      {art}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[t.heading, { fontSize: 17, lineHeight: 22, color: c.textPrimary }]}>{title}</Text>
        <Text style={[t.caption, { fontSize: 14, lineHeight: 19, color: c.textSecondary }]}>{text}</Text>
      </View>
      <Icon name="chev" size={18} color={c.textMuted} strokeWidth={2.4} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  deep: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 6 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  card: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tall: { minHeight: 68, paddingVertical: space.md },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, minHeight: 48, borderRadius: 16, borderWidth: 2, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  list: { paddingHorizontal: space.base, borderRadius: 22 },
});
