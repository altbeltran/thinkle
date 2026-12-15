import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';

/**
 * Lifts its content in with a small springy hop when it first appears. Give
 * siblings increasing delays for a playful cascade. Reduced motion shows it at once.
 */
export function PopIn({
  children,
  delay = 0,
  style,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const shown = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      shown.value = 1;
      return;
    }
    shown.value = withDelay(delay, withSpring(1, { damping: 13, stiffness: 170 }));
  }, [delay, reduceMotion, shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value * 1.8),
    transform: [{ translateY: (1 - shown.value) * 18 }, { scale: 0.94 + shown.value * 0.06 }],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
