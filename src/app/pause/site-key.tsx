import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassButton, Icon, KeyboardRoom, PrimaryButton, Reveal, ScreenBackground, TalkSheet, TextButton, guardDate } from '@/components';
import { useTurtleName } from '@/game/store';
import { tr, trCount } from '@/i18n';
import { formatClock } from '@/lib/format';
import { KEY_LENGTH, keyWaitUntil, offAt, requestOff, settle, tryKey } from '@/lib/siteGuard';
import { leavePause, leavePauseTo } from '@/services/foregroundWatcher';
import { useSiteGuard } from '@/store/siteGuard';
import { space, useTheme } from '@/theme';
import { Turtle } from '@/turtle';

/**
 * "Really need it?" (Geoff, 2026-10-04: PK4). Ask the friend for the key and
 * type it in: the right key ends the lock (the switches stay on until the
 * user switches them off). Can't reach them: switching off takes 24 hours.
 */
export default function SiteKeyScreen() {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const turtle = useTurtleName();
  const params = useLocalSearchParams<{ demo?: string }>();
  const stored = useSiteGuard((s) => s.guard);
  const loaded = useSiteGuard((s) => s.loaded);
  const save = useSiteGuard((s) => s.save);
  const [digits, setDigits] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [talk, setTalk] = useState(false);
  useEffect(() => {
    if (!loaded) void useSiteGuard.getState().load();
  }, [loaded]);

  const now = Date.now();
  const guard = settle(stored, now);
  const friend = guard.key?.friend ?? null;
  const waitUntil = keyWaitUntil(guard, now);
  const switchOffAt = offAt(guard);

  async function check(value: string) {
    const attempt = tryKey(guard, value, Date.now());
    await save(attempt.guard);
    setDigits('');
    if (attempt.ok) {
      setDone(true);
      setMessage(null);
      return;
    }
    setMessage(
      attempt.waitUntil
        ? tr('Too many tries. Try again at {time}.', { time: formatClock(new Date(attempt.waitUntil)) })
        : trCount(attempt.left, 'That’s not the key. {n} try left.', 'That’s not the key. {n} tries left.'),
    );
  }

  function type(value: string) {
    const clean = value.replace(/\D/g, '').slice(0, KEY_LENGTH);
    setDigits(clean);
    setMessage(null);
    if (clean.length === KEY_LENGTH) void check(clean);
  }

  function askFriend() {
    void Share.share({ message: tr('{name}, can I have my Protecturtle key? Ask me why first.', { name: friend ?? '' }) }).catch(() => undefined);
  }

  function switchOffLater() {
    Alert.alert(tr('Ask {turtle} to get up?', { turtle }), tr('That takes him 24 hours. He is a turtle. Until then you can still change your mind.'), [
      { text: tr('Stay put'), style: 'cancel' },
      { text: tr('Get up'), onPress: () => void save(requestOff(guard, Date.now())) },
    ]);
  }

  if (done || !guard.lock) {
    return (
      <ScreenBackground>
        <View style={[styles.content, { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }]}>
          <View style={styles.top}>
            <View style={styles.unlock}>
              <Turtle pose="hello" height={170} move="hop" />
            </View>
            <Reveal play={done} delay={900} style={styles.top}>
              <Text accessibilityRole="header" style={[t.display, styles.title, { color: c.textPrimary }]}>{tr('The lock is off.')}</Text>
              <Text style={[t.body, { color: c.textSecondary }]}>{tr('{turtle} stays put until you send him away yourself, at your rabbit holes.', { turtle })}</Text>
            </Reveal>
          </View>
          <Reveal play={done} delay={1300} style={styles.actions}>
            <PrimaryButton label={tr('Leave this site')} onPress={() => void (params.demo ? router.back() : leavePause('home'))} />
            <TextButton label={tr('To my rabbit holes')} onPress={() => (params.demo ? router.back() : leavePauseTo('/settings/sites'))} />
          </Reveal>
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <KeyboardRoom>
        <ScrollView style={{ marginTop: insets.top }} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: space.lg, paddingBottom: insets.bottom + space.xl }]}>
          <View style={styles.top}>
            <TextButton label={tr('‹ Back')} onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
            <Text accessibilityRole="header" style={[t.display, styles.title, { color: c.textPrimary }]}>{tr('Really need it?')}</Text>
            <Text style={[t.body, { color: c.textSecondary }]}>
              {friend ? tr('Then ask {name} for your key. You can still decide not to.', { name: friend }) : tr('Nobody has a key. You can still ask {turtle} to get up. That takes him 24 hours.', { turtle })}
            </Text>
          </View>

          {friend ? (
            <View style={styles.actions}>
              <GlassButton label={tr('Message {name}', { name: friend })} onPress={askFriend} />
              <View>
                <View style={styles.boxes} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  {Array.from({ length: KEY_LENGTH }, (_, i) => (
                    <View key={i} style={[styles.box, { borderColor: i < digits.length ? c.accent : c.glassBorder, backgroundColor: c.glass, opacity: waitUntil ? 0.4 : 1 }]}>
                      {/* Each digit drops into its box. */}
                      <Reveal key={`${i}-${digits[i] ?? ''}`} play={digits[i] !== undefined} duration={250} kind="pop">
                        <Text style={[t.title, { color: c.textPrimary }]}>{digits[i] ?? ''}</Text>
                      </Reveal>
                    </View>
                  ))}
                </View>
                {/* The field itself lies over the boxes, unseen. A tap on it brings the keyboard back, also after they went to
                    ask their friend, and holding it pastes what the friend sent. A tap that only asked for the focus did nothing then. */}
                <TextInput
                  value={digits}
                  onChangeText={type}
                  keyboardType="number-pad"
                  editable={waitUntil === null}
                  autoFocus={waitUntil === null}
                  caretHidden
                  accessibilityLabel={tr('Type {name}’s key, {n} digits', { name: friend, n: KEY_LENGTH })}
                  style={styles.field}
                />
              </View>
              {message || waitUntil ? (
                <Text accessibilityLiveRegion="polite" style={[t.caption, { color: c.amber }]}>
                  {message ?? tr('Too many tries. Try again at {time}.', { time: formatClock(new Date(waitUntil!)) })}
                </Text>
              ) : (
                <Text style={[t.caption, { color: c.textMuted }]}>{tr('With the key, the lock ends.')}</Text>
              )}
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTalk(true)}
              style={({ pressed }) => [styles.talk, { borderColor: c.glassBorder, backgroundColor: c.glass, opacity: pressed ? 0.85 : 1 }]}
            >
              <Icon name="msg" size={20} color={c.accent} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[t.bodyMedium, { color: c.textPrimary }]}>{tr('Talk to someone')}</Text>
                <Text style={[t.caption, { color: c.textMuted }]}>{tr('Free and anonymous, by chat or phone')}</Text>
              </View>
            </Pressable>
            {switchOffAt ? (
              <Text style={[t.caption, { color: c.amber, textAlign: 'center' }]}>{tr('{turtle} is getting up. Done on {date}.', { turtle, date: guardDate(switchOffAt, true) })}</Text>
            ) : (
              <TextButton label={friend ? tr('Can’t reach {name}? Ask {turtle} to get up · 24 hours', { name: friend, turtle }) : tr('Ask him to get up · takes 24 hours')} onPress={switchOffLater} />
            )}
          </View>
        </ScrollView>
      </KeyboardRoom>
      <TalkSheet visible={talk} onClose={() => setTalk(false)} category={guard.gambling ? 'gambling' : 'adult'} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: space.lg, justifyContent: 'space-between', gap: space.xl },
  top: { gap: space.md },
  unlock: { alignItems: 'flex-start', paddingBottom: space.sm },
  title: { fontSize: 32, lineHeight: 38 },
  actions: { gap: space.md },
  boxes: { flexDirection: 'row', gap: 6, minHeight: 56 },
  box: { flex: 1, height: 56, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  // Letters this small: a tap on any box lands behind them, so the next digit always comes last.
  field: { ...StyleSheet.absoluteFillObject, padding: 0, fontSize: 1, color: 'transparent', backgroundColor: 'transparent' },
  talk: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, padding: space.md, borderRadius: 20, borderWidth: 2, borderBottomWidth: 4 },
});
