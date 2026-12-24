import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';

/** Floats its content gently up and down, to point at the thing to do next. Still with reduced motion. */
export function Bob({
  children,
  by = 4,
  duration = 800,
  style,
}: {
  children: ReactNode;
  by?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(t);
      t.value = 0;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(t);
  }, [reduceMotion, duration, t]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: -t.value * by }] }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}
