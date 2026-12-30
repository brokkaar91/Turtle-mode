import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppIcon, GlassCard, Toggle, thud } from '@/components';
import { useTurtleName } from '@/game/store';
import { tr } from '@/i18n';
import { siteOfApp } from '@/lib/sites';
import { syncNativeWatchLists } from '@/services/foregroundWatcher';
import { useSettings } from '@/store/settings';
import { space, useTheme } from '@/theme';
import { Thing } from '@/turtle';

/**
 * The back door: TikTok has an agreement, and tiktok.com was wide open. With it
 * closed the website of an app counts as that app: the same shield, the same
 * minutes. Off until they ask for it, because he then reads the address bar.
 */
export function BackDoor({ apps }: { apps: { pkg: string; label: string }[] }) {
  const { c, t } = useTheme();
  const turtle = useTurtleName();
  const closed = useSettings((s) => s.isModuleOn('backDoor'));
  const first = apps[0]!;
  return (
    <GlassCard style={[styles.card, { backgroundColor: closed ? c.accentTint : c.goldTint, borderColor: closed ? c.accentBorder : c.goldBorder }]}>
      <Thing name={closed ? 'door' : 'doorOpen'} size={84} style={styles.door} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={[t.heading, { flex: 1, fontSize: 19, lineHeight: 25, color: c.textPrimary }]}>{tr('The back door')}</Text>
          <Toggle
            value={closed}
            label={tr('Close the back door')}
            onChange={(v) => {
              thud(v);
              void useSettings.getState().setModule('backDoor', v).then(() => syncNativeWatchLists());
            }}
          />
        </View>
        <Text style={[t.body, { fontSize: 15, lineHeight: 21, color: c.textSecondary }]}>
          {closed
            ? tr('Closed. In your browser the same agreement counts now, with the same minutes.')
            : tr('{app} guarded, but {site} wide open? {turtle} can stand there too. Same agreement, same minutes.', { app: first.label, site: siteOfApp(first.pkg)!.hosts[0]!, turtle })}
        </Text>
        <View style={styles.icons}>
          {apps.slice(0, 7).map((a) => <AppIcon key={a.pkg} packageName={a.pkg} label={a.label} size={28} />)}
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.base },
  door: { marginLeft: -6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  icons: { flexDirection: 'row', gap: 6, marginTop: 4 },
});
