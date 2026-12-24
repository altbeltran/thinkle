import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';

/** One small overshoot, then still: it is over within half a second. */
const SPRING = { mass: 1, damping: 17, stiffness: 170 };

/** Slides its content in from one side when it appears. Reduced motion shows it in place. */
export function SlideIn({
  children,
  from,
  distance = 180,
  delay = 0,
  style,
}: {
  children: ReactNode;
  from: 'left' | 'right';
  distance?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const shown = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    shown.value = reduceMotion ? 1 : withDelay(delay, withSpring(1, SPRING));
  }, [reduceMotion, delay, shown]);
  const side = from === 'left' ? -1 : 1;
  const motion = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value * 2),
    transform: [{ translateX: (1 - shown.value) * distance * side }],
  }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}
