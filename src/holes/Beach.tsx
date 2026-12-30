import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { space, useTheme } from '@/theme';

const EDGE = 10;

/** The beach with the holes on it: the sea at the top, then what to do, the holes, and what the turtle thinks of it. */
export function Beach({ columns, most, title, note, below, children }: {
  columns: number;
  /** The widest a hole gets, on a tablet. */
  most: number;
  title?: string;
  note?: string;
  /** Under the holes, instead of the note. */
  below?: React.ReactNode;
  children: (size: number) => React.ReactNode;
}) {
  const { c, t } = useTheme();
  const room = useWindowDimensions().width - 2 * space.lg - 2 * EDGE - 4;
  const size = Math.min(most, Math.floor(room / columns));
  return (
    <View style={[styles.beach, { backgroundColor: c.sand, borderColor: c.wetSand }]}>
      {/* In a box of its own: on a phone "100%" of something that floats is without the padding around it (seen on Android, 2026-12-30). */}
      <View style={styles.sea}>
        <Svg width="100%" height={34} viewBox="0 0 320 34" preserveAspectRatio="none">
          <Path d="M0 0H320V20C280 32 240 14 200 24C160 34 120 16 80 24C50 30 24 22 0 28Z" fill={c.foam} />
          <Path d="M0 0H320V11C280 22 240 6 200 15C160 24 120 8 80 15C50 20 24 13 0 18Z" fill={c.sea} />
        </Svg>
      </View>
      <Svg width={60} height={16} viewBox="0 0 60 16" style={styles.pebbles}><Ellipse cx={14} cy={10} rx={11} ry={4} fill={c.wetSand} /><Ellipse cx={44} cy={6} rx={7} ry={3} fill={c.wetSand} /></Svg>
      {title ? <Text style={[t.heading, styles.title, { color: c.textPrimary }]}>{title}</Text> : null}
      <View style={styles.holes}>{children(size)}</View>
      {below ?? (note ? <Text accessibilityLiveRegion="polite" style={[t.bodyMedium, styles.note, { color: c.textPrimary }]}>{note}</Text> : null)}
    </View>
  );
}

const styles = StyleSheet.create({
  beach: { borderRadius: 24, borderWidth: 2, borderBottomWidth: 6, overflow: 'hidden', paddingHorizontal: EDGE, paddingTop: 44, paddingBottom: space.base, gap: space.sm },
  sea: { position: 'absolute', left: 0, right: 0, top: 0 },
  pebbles: { position: 'absolute', right: 14, bottom: 8 },
  title: { fontSize: 18, lineHeight: 24, textAlign: 'center', paddingHorizontal: space.sm },
  holes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: space.sm },
  note: { fontSize: 15, lineHeight: 21, textAlign: 'center', paddingHorizontal: space.sm },
});
