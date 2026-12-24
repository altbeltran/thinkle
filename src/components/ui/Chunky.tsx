import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { tapFeedback } from '@/lib/feedback';
import { radius } from '@/theme/tokens';
import { shade } from '@/theme/shade';

export interface ChunkyProps extends Omit<PressableProps, 'style' | 'children'> {
  color: string;
  /** The solid side you see under the button; darker than `color` unless given. */
  edge?: string;
  outline?: string;
  /** How far it stands up, and so how far it sinks when pressed. */
  depth?: number;
  corner?: number;
  /** Size and place in the layout. */
  style?: StyleProp<ViewStyle>;
  /** Padding and arrangement of what's on the button. */
  faceStyle?: StyleProp<ViewStyle>;
  /** Plays the soft tap sound (default true). */
  sound?: boolean;
  children?: ReactNode;
}

/**
 * A solid game button: it stands up from the page, sinks to its base while held, and
 * pops back with a click. The press itself is the feedback, so it also works with
 * reduced motion, where it simply moves without the spring.
 */
export function Chunky({
  color,
  edge = shade(color),
  outline,
  depth = 5,
  corner = radius.lg,
  style,
  faceStyle,
  sound = true,
  children,
  onPress,
  onPressIn,
  onPressOut,
  ...rest
}: ChunkyProps) {
  const reduceMotion = useReduceMotion();
  const down = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ translateY: down.value * depth }] }));

  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        down.set(reduceMotion ? 1 : withTiming(1, { duration: 60 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        down.set(reduceMotion ? 0 : withSpring(0, { damping: 9, stiffness: 420, mass: 0.6 }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        tapFeedback(sound);
        onPress?.(e);
      }}
      style={style}>
      <View style={[styles.edge, { top: depth, backgroundColor: edge, borderRadius: corner }]} />
      <Animated.View
        style={[
          styles.face,
          { backgroundColor: color, borderRadius: corner, marginBottom: depth },
          outline ? { borderWidth: 2, borderColor: outline } : null,
          faceStyle,
          sink,
        ]}>
        <View pointerEvents="none" style={[styles.gloss, { left: Math.min(corner * 0.6, 16) }]} />
        {children}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // Grows, so buttons side by side end up equally tall.
  face: { flexGrow: 1 },
  /** A small shine near the top left corner. */
  gloss: {
    position: 'absolute',
    top: 5,
    width: 16,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
});
