import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { palette } from '@/theme/tokens';

const GLOW: Record<number, string> = {
  2: palette.sunshine.base,
  3: palette.peach.base,
  4: palette.coral.base,
};

/**
 * Lights up the edge of the screen while a combo is running, warmer as it grows. It fades
 * in and out and never flashes; the ×2, ×3 and ×4 badge says the same thing in numbers.
 */
export function ComboGlow({ multiplier }: { multiplier: number }) {
  const reduceMotion = useReduceMotion();
  const on = multiplier > 1;
  const shown = useSharedValue(0);
  useEffect(() => {
    const target = on ? 1 : 0;
    shown.value = reduceMotion ? target : withTiming(target, { duration: 300 });
  }, [on, reduceMotion, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value }));
  const color = GLOW[Math.min(multiplier, 4)] ?? GLOW[2];
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.glow, { borderColor: color, boxShadow: `inset 0px 0px 26px 8px ${color}` }, style]}
    />
  );
}

const styles = StyleSheet.create({
  glow: { ...StyleSheet.absoluteFill, borderWidth: 3, zIndex: 4 },
});
