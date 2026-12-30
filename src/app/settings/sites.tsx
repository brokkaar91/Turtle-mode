import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AccessibilityNotice, AppIcon, GlassCard, Icon, SettingsScreen, Toggle, thud, useNeedsAccessibility, useOnShow } from '@/components';
import { FEATURES, SITE_GUARD_ENABLED } from '@/config/features';
import { APP_HOLES, HOLES } from '@/data/sites';
import { getSetting, setSetting } from '@/db/repositories';
import { usePact } from '@/deal/usePact';
import { useTurtleName } from '@/game/store';
import { BackDoor } from '@/holes/BackDoor';
import { Beach } from '@/holes/Beach';
import { DeepHoles } from '@/holes/DeepHoles';
import { Hole, NewHole } from '@/holes/Hole';
import { language, tr } from '@/i18n';
import { activeCategories } from '@/lib/siteGuard';
import { appBehind, normalizeSite, siteKey, siteName, siteOfApp } from '@/lib/sites';
import { syncNativeWatchLists } from '@/services/foregroundWatcher';
import { requirePremium } from '@/store/premium';
import { useSettings } from '@/store/settings';
import { useSiteGuard } from '@/store/siteGuard';
import { space, useTheme } from '@/theme';

/**
 * Rabbit holes (docs/TURTLE.md): the websites that stay closed. First the back
 * door, for the websites of the apps they have an agreement about. Then the
 * beach: every site is a hole that Hugo the hare dug, and a tap makes the turtle
 * sit on it. The two deep ones are gambling and 18+ sites. Only the address in
 * the browser is read, and only while something here is closed.
 */
export default function RabbitHoles() {
  const { c, t } = useTheme();
  const settings = useSettings();
  const pact = usePact();
  const turtle = useTurtleName();
  const needsAccessibility = useNeedsAccessibility();
  const deep = useSiteGuard((s) => activeCategories(s.guard).length);
  const [stored, setStored] = useState<string[] | null>(null);
  /** Their own holes of this visit: one opened by mistake is still there to close. */
  const [own, setOwn] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);

  useOnShow(
    useCallback(() => {
      void getSetting<string[]>('blockedSites', []).then((sites) => {
        // vinted.nl and vinted.be are one hole.
        const closed = [...new Set(sites.map(siteKey))];
        setStored(closed);
        setOwn((was) => [...new Set([...was, ...closed])]);
      });
    }, []),
  );

  // Switched off as a whole (an earlier version could): then every hole is open, whatever the list says.
  const closed = settings.isModuleOn('websites') ? (stored ?? []) : [];

  async function save(next: string[]) {
    setStored(next);
    await setSetting('blockedSites', next);
    if (!settings.isModuleOn('websites')) await settings.setModule('websites', true);
    await syncNativeWatchLists();
  }
  function add(site: string) {
    setAdding(false);
    thud(true);
    setOwn((was) => (was.includes(site) ? was : [...was, site]));
    if (!closed.includes(site)) void save([...closed, site]);
  }
  const tap = (site: string) => void save(closed.includes(site) ? closed.filter((s) => s !== site) : [...closed, site]);

  const apps = pact.mine.filter((a) => siteOfApp(a.pkg));
  const packages = apps.map((a) => a.pkg);
  const always = [...APP_HOLES.filter((s) => !appBehind(s, packages)), ...HOLES[language()].filter((s) => !appBehind(s, packages))];
  const holes = [...always, ...own.filter((s) => !always.includes(s))];

  // Their list and their apps are read first: a hole that turns up later moves the others under a thumb.
  if (!pact.ready || !stored) return <SettingsScreen backLabel={tr('Deal')} title={tr('Rabbit holes')}>{null}</SettingsScreen>;
  return (
    <SettingsScreen backLabel={tr('Deal')} title={tr('Rabbit holes')} subtitle={tr('Sites you fall into, and crawl out of two hours later.')}>
      {needsAccessibility ? <AccessibilityNotice feature={tr('Closing websites')} /> : null}
      {FEATURES.backDoor && apps.length > 0 ? <BackDoor apps={apps} /> : null}

      <Beach
        columns={3}
        most={128}
        title={tr('Tap a hole. {turtle} sits on it.', { turtle })}
        note={closed.length + deep > 1 ? tr('{turtle} is sitting on {n} holes at once. We don’t know how either.', { turtle, n: closed.length + deep }) : tr('Hares don’t dig holes. Hugo does.')}
        below={adding ? <OwnHole onAdd={add} /> : null}
      >
        {(size) => (
          <>
            {holes.map((site, i) => (
              <Hole key={site} size={size} name={siteName(site)} label={tr('Close {site}', { site: siteName(site) })} closed={closed.includes(site)} phase={i} onPress={() => tap(site)} tile={(s) => <AppIcon packageName="" label={site} size={s} site />} />
            ))}
            <NewHole size={size} name={tr('Your own')} label={tr('Close a site of your own')} onPress={() => setAdding(!adding)} />
          </>
        )}
      </Beach>

      {SITE_GUARD_ENABLED ? <DeepHoles /> : null}

      {FEATURES.browserAi ? (
        <GlassCard style={styles.row}>
          <Icon name="bulb" size={22} color={c.link} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[t.heading, { color: c.textPrimary }]}>{tr('AI sites in your browser')}</Text>
            <Text style={[t.caption, { color: c.textSecondary }]}>{tr('ChatGPT, Gemini and others get the same Think first question as the apps.')}</Text>
          </View>
          <Toggle
            value={settings.isModuleOn('browserAi')}
            label={tr('Think first on AI sites')}
            onChange={(v) => {
              if (v && !requirePremium()) return;
              void settings.setModule('browserAi', v).then(() => syncNativeWatchLists());
            }}
          />
        </GlassCard>
      ) : null}

      <View style={[styles.row, { alignItems: 'flex-start' }]}>
        <Icon name="eye" size={18} color={c.textSecondary} />
        <Text style={[t.caption, { flex: 1, fontSize: 14, lineHeight: 20, color: c.textSecondary }]}>
          {tr('This works in Chrome, Samsung Internet, Firefox, Brave and Edge. {turtle} sees only the address, never the page, and only while something here is closed. It never leaves your phone.', { turtle })}
        </Text>
      </View>
    </SettingsScreen>
  );
}

/** A hole of their own, right on the beach: type the address, and he sits on it. */
function OwnHole({ onAdd }: { onAdd: (site: string) => void }) {
  const { c, t } = useTheme();
  const [draft, setDraft] = useState('');
  const [wrong, setWrong] = useState(false);
  function add() {
    const site = normalizeSite(draft);
    if (site) onAdd(siteKey(site));
    else setWrong(true);
  }
  return (
    <View style={styles.own}>
      <Text accessibilityRole="header" nativeID="own-hole" style={[t.heading, { textAlign: 'center', color: c.textPrimary }]}>{tr('Where do you always end up?')}</Text>
      <View style={styles.row}>
        <TextInput
          accessibilityLabelledBy="own-hole"
          autoFocus
          value={draft}
          onChangeText={(v) => {
            setDraft(v);
            setWrong(false);
          }}
          onSubmitEditing={add}
          placeholder={tr('example.com')}
          placeholderTextColor={c.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          style={[t.heading, styles.input, { color: c.textPrimary, borderColor: wrong ? c.amberBorder : c.ink, backgroundColor: c.glass }]}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Close this site')} onPress={add} style={({ pressed }) => [styles.add, { backgroundColor: c.lime, borderColor: c.ink, borderBottomColor: c.limeEdge, opacity: pressed ? 0.8 : 1 }]}>
          <Icon name="check" size={26} color={c.textOnAccent} strokeWidth={3} />
        </Pressable>
      </View>
      {wrong ? <Text accessibilityLiveRegion="polite" style={[t.bodyMedium, { fontSize: 15, lineHeight: 21, textAlign: 'center', color: c.textPrimary }]}>{tr('That’s not an address yet. Try something like reddit.com.')}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  own: { gap: space.sm, paddingTop: space.sm },
  input: { flex: 1, minHeight: 56, borderWidth: 2, borderRadius: 18, paddingHorizontal: space.base },
  add: { width: 56, height: 56, borderRadius: 18, borderWidth: 2, borderBottomWidth: 6, alignItems: 'center', justifyContent: 'center' },
});
