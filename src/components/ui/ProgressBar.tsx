import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { colors, palette, radius, type Hue } from '@/theme/tokens';

export interface ProgressBarProps {
  /** 0–1 */
  value: number;
  hue?: Hue;
  /** For a color outside the hues, such as a rank's. */
  color?: string;
  height?: number;
  /** Read by screen readers, e.g. "Level progress". */
  label: string;
  trackColor?: string;
  /** Smoothly animate changes (default). Turn off for bars that update constantly, like timers. */
  animate?: boolean;
}

export function ProgressBar({
  value,
  hue = 'lavender',
  color = palette[hue].base,
  height = 14,
  label,
  trackColor,
  animate = true,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, value));
  const instant = useReduceMotion() || !animate;
  const width = useSharedValue(instant ? clamped : 0);

  useEffect(() => {
    width.value = instant ? clamped : withTiming(clamped, { duration: 700 });
  }, [clamped, instant, width]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { height, borderRadius: height, backgroundColor: trackColor ?? colors.surfaceMuted }]}>
      <Animated.View style={[styles.fill, { borderRadius: height, backgroundColor: color }, fillStyle]}>
        <View style={[styles.shine, { borderRadius: height }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
  fill: { height: '100%', minWidth: 0, borderRadius: radius.pill },
  shine: {
    position: 'absolute',
    top: 3,
    left: 6,
    right: 6,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
});
