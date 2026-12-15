import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';
import { palette } from '@/theme/tokens';

const VIEWBOX = '0 0 400 800';

/**
 * Soft decorative blobs and sparkles behind page content. Purely visual.
 * `lively` lets the blobs drift and the sparkles twinkle slowly — only for menu
 * screens, never during a game, and never with reduced motion.
 */
export function Backdrop({ tint = 'lavender' as keyof typeof palette, lively = false }) {
  const reduceMotion = useReduceMotion();
  const live = lively && !reduceMotion;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Drift live={live}>
        <Svg width="100%" height="100%" preserveAspectRatio="xMidYMin slice" viewBox={VIEWBOX}>
          <Circle cx={380} cy={40} r={110} fill={palette[tint].soft} />
          <Circle cx={-10} cy={330} r={80} fill={palette.sky.soft} />
          <Circle cx={410} cy={620} r={90} fill={palette.mint.soft} />
        </Svg>
      </Drift>
      <Twinkle live={live} duration={1700} delay={0}>
        <Svg width="100%" height="100%" preserveAspectRatio="xMidYMin slice" viewBox={VIEWBOX}>
          <Sparkle x={330} y={150} size={10} color={palette.sunshine.base} />
          <Sparkle x={360} y={460} size={8} color={palette.coral.base} />
          <Circle cx={60} cy={540} r={4} fill={palette.sky.base} opacity={0.5} />
        </Svg>
      </Twinkle>
      <Twinkle live={live} duration={2300} delay={800}>
        <Svg width="100%" height="100%" preserveAspectRatio="xMidYMin slice" viewBox={VIEWBOX}>
          <Sparkle x={40} y={110} size={7} color={palette.lavender.base} />
          <Sparkle x={210} y={700} size={6} color={palette.sunshine.base} />
          <Circle cx={300} cy={300} r={3} fill={palette.grape.base} opacity={0.5} />
        </Svg>
      </Twinkle>
    </View>
  );
}

function Drift({ live, children }: { live: boolean; children: ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!live) {
      cancelAnimation(t);
      t.value = 0;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [live, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: t.value * 14 - 7 }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

function Twinkle({
  live,
  duration,
  delay,
  children,
}: {
  live: boolean;
  duration: number;
  delay: number;
  children: ReactNode;
}) {
  const t = useSharedValue(1);
  useEffect(() => {
    if (!live) {
      cancelAnimation(t);
      t.value = 1;
      return;
    }
    t.value = withDelay(delay, withRepeat(withTiming(0.25, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [live, duration, delay, t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

export function Sparkle({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const s = size;
  return (
    <Path
      d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`}
      fill={color}
    />
  );
}
