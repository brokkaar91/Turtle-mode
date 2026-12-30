import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { helpLinesFor } from '@/data/help';
import { dateLocale, language, tr } from '@/i18n';
import { phoneRegion } from '@/i18n/detect';
import { formatClock } from '@/lib/format';
import type { SiteCategory } from '@/lib/siteCategories';
import { space, useTheme } from '@/theme';

import BottomSheet from './BottomSheet';
import { TextButton } from './Buttons';
import Icon from './Icon';

/** "3 November", or "Monday 5 October, 12:00" with the time. */
export function guardDate(ms: number, withTime = false): string {
  const d = new Date(ms);
  const day = d.toLocaleDateString(dateLocale(), withTime ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' });
  return withTime ? `${day}, ${formatClock(d)}` : day;
}

/** "Talk to someone": real, free, anonymous places, the ones about this category first. */
export function TalkSheet({ visible, onClose, category }: { visible: boolean; onClose: () => void; category: SiteCategory | null }) {
  const { c, t } = useTheme();
  return (
    <BottomSheet visible={visible} onClose={onClose} footer={<TextButton label={tr('Close')} onPress={onClose} />}>
      <Text accessibilityRole="header" style={[t.title, { color: c.textPrimary }]}>{tr('Talk to someone')}</Text>
      <Text style={[t.caption, { color: c.textSecondary }]}>{tr('Free and anonymous. You don’t have to have it all figured out.')}</Text>
      {helpLinesFor(category, language(), phoneRegion()).map((line) => (
        <Pressable
          key={line.id}
          accessibilityRole="link"
          accessibilityLabel={`${line.name}, ${line.what()}`}
          onPress={() => void Linking.openURL(line.url)}
          style={({ pressed }) => [styles.line, { borderColor: c.glassBorder, opacity: pressed ? 0.8 : 1 }]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[t.bodyMedium, { color: c.textPrimary }]}>
              {line.name} <Text style={[t.caption, { color: c.textMuted }]}>· {line.country}</Text>
            </Text>
            <Text style={[t.caption, { color: c.textSecondary }]}>{line.what()}</Text>
          </View>
          <Icon name="chev" size={16} color={c.textMuted} />
        </Pressable>
      ))}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm, borderBottomWidth: 2 },
});
