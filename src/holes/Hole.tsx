import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Icon, thud, useMotionOn } from '@/components';
import { useTheme } from '@/theme';
import { Thing, Turtle } from '@/turtle';

/**
 * A rabbit hole on the beach (docs/TURTLE.md): Hugo the hare holds up what is
 * in it. A tap, and the turtle sits on it: that site is closed. With "Remove
 * animations" on, one is simply there and the other is not.
 */

/** Everything in it is drawn for a hole this wide. */
const W = 98;
/** Where the front of the rim is highest: what goes down disappears behind it. */
const FRONT = 193 / 240;

export function Hole({ size, name, label, closed, locked = false, tile, phase = 0, onPress }: {
  size: number;
  /** Under it. */
  name: string;
  /** For TalkBack: what the switch does. */
  label: string;
  closed: boolean;
  /** A lock on it: he stays put. */
  locked?: boolean;
  /** What Hugo holds up, this many dp large. */
  tile: (size: number) => React.ReactNode;
  /** Every hare bobs at his own moment. */
  phase?: number;
  onPress: () => void;
}) {
  const { c, t } = useTheme();
  const motion = useMotionOn();
  const k = size / W;
  const first = useRef(true);
  /** 1: the hare is up. */
  const hare = useSharedValue(closed ? 0 : 1);
  /** 1: the turtle sits. */
  const sits = useSharedValue(closed ? 1 : 0);
  /** 1: he just landed. */
  const flat = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    const now = first.current || !motion;
    first.current = false;
    if (now) {
      hare.value = closed ? 0 : 1;
      sits.value = closed ? 1 : 0;
      return;
    }
    if (closed) {
      hare.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.quad) });
      sits.value = withDelay(110, withTiming(1, { duration: 190, easing: Easing.in(Easing.quad) }));
      flat.value = withDelay(300, withSequence(withTiming(1, { duration: 70 }), withSpring(0, { damping: 7, stiffness: 220 })));
    } else {
      sits.value = withTiming(0, { duration: 170, easing: Easing.out(Easing.quad) });
      hare.value = withDelay(130, withSpring(1, { damping: 9, stiffness: 170 }));
    }
  }, [closed, motion, hare, sits, flat]);

  useEffect(() => {
    if (!motion || closed) {
      bob.value = 0;
      return;
    }
    const half = { duration: 1300, easing: Easing.inOut(Easing.sin) };
    bob.value = withDelay(phase * 370, withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1));
    return () => cancelAnimation(bob);
  }, [motion, closed, phase, bob]);

  const hugo = useAnimatedStyle(() => ({ transform: [{ translateY: size * 0.68 * (1 - hare.value) + 2.5 * k * bob.value }] }));
  const turtle = useAnimatedStyle(() => ({
    opacity: Math.min(1, sits.value * 2.5),
    transform: [{ translateY: -46 * k * (1 - sits.value) }, { scaleX: 1 + 0.08 * flat.value }, { scaleY: 1 - 0.12 * flat.value }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: closed }}
      accessibilityLabel={label}
      onPress={() => {
        thud(!closed);
        onPress();
      }}
      style={({ pressed }) => [styles.cell, { width: size, transform: [{ scale: pressed ? 0.95 : 1 }] }]}
    >
      <View pointerEvents="none" style={{ width: size, height: size * 0.95 }}>
        <Thing name="hole" size={size} style={styles.over} />
        <View style={[styles.over, { width: size, height: size * FRONT, overflow: 'hidden' }]}>
          <Animated.View style={[{ width: size, height: size }, hugo]}>
            <Thing name="ears" size={size} style={[styles.over, { top: 2 * k }]} />
            <View style={[styles.tile, { top: 40 * k }]}>
              <View style={{ borderWidth: 2.4 * k, borderColor: '#10243E', borderRadius: 14 * k, overflow: 'hidden', transform: [{ rotate: '-5deg' }] }}>{tile(Math.round(38 * k))}</View>
            </View>
            <Thing name="paws" size={size} style={[styles.over, { top: -3 * k }]} />
          </Animated.View>
        </View>
        <Thing name="holeRim" size={size} style={styles.over} />
        <Animated.View style={[styles.sits, { bottom: 7 * k }, turtle]}>
          <Turtle pose="sit" height={74 * k} {...(closed ? { move: 'breathe' as const } : {})} />
        </Animated.View>
        {locked ? <Thing name="lock" size={27 * k} style={{ position: 'absolute', right: 8 * k, top: 34 * k }} /> : null}
      </View>
      <View style={[styles.name, { borderColor: closed ? c.ink : 'transparent', backgroundColor: closed ? c.lime : 'transparent' }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[t.button, { fontSize: 15, lineHeight: 20, color: closed ? c.textOnAccent : c.textPrimary }]}>{name}</Text>
      </View>
    </Pressable>
  );
}

/** The last one: still empty, for a site of their own. */
export function NewHole({ size, name, label, onPress }: { size: number; name: string; label: string; onPress: () => void }) {
  const { c, t } = useTheme();
  const k = size / W;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [styles.cell, { width: size, transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
      <View pointerEvents="none" style={{ width: size, height: size * 0.95 }}>
        <Thing name="hole" size={size} style={styles.over} />
        <View style={[styles.tile, { top: 42 * k }]}>
          <View style={{ width: 38 * k, height: 38 * k, borderRadius: 13 * k, borderWidth: 2.4 * k, borderBottomWidth: 5 * k, borderColor: '#10243E', borderBottomColor: c.limeEdge, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={22 * k} color={c.textOnAccent} strokeWidth={3.4} />
          </View>
        </View>
        <Thing name="holeRim" size={size} style={styles.over} />
      </View>
      <View style={[styles.name, { borderColor: 'transparent' }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[t.button, { fontSize: 15, lineHeight: 20, color: c.textPrimary }]}>{name}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center' },
  over: { position: 'absolute', left: 0, top: 0 },
  tile: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  sits: { position: 'absolute', left: 0, right: 0, alignItems: 'center', transformOrigin: 'bottom' },
  name: { maxWidth: '100%', borderRadius: 999, borderWidth: 2, paddingHorizontal: 9, paddingVertical: 1 },
});
