import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { TurtleNative } from '@/native/TurtleNative';

/**
 * Keeps what is typed in above the keyboard. The app draws from edge to edge,
 * so Android no longer makes room for a keyboard by itself. Only while it is up:
 * once it was put away React Native left a strip as high as the bars of the phone
 * empty, with the button floating above it (a real Android 14, 2026-12-27).
 * And it moves along when the keyboard grows: React Native's own view hears only
 * once how high it is, and the one for looking up an emoji is higher. What was
 * typed stood behind it (the same Android, 2027-01-02).
 */
export default function KeyboardRoom({ children }: { children: React.ReactNode }) {
  const typing = useTyping();
  /** Where the keyboard begins, and where this view ends. */
  const [top, setTop] = useState<number | null>(null);
  const [end, setEnd] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setTop(e.endCoordinates.screenY));
    return () => show.remove();
  }, []);
  useEffect(() => {
    if (!typing) return;
    const moves = TurtleNative.onKeyboard(setTop);
    return () => moves?.remove();
  }, [typing]);
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => setEnd(layout.y + layout.height)}
      style={[styles.fill, typing && top !== null && { paddingBottom: Math.max(0, end - top) }]}
    >
      {children}
    </View>
  );
}

/** While someone types, the buttons under the page give their room to what is typed. */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return typing;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
