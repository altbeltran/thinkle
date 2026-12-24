import { useEffect } from 'react';
import { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';

/** A value that glides to its new target whenever that changes. Reduced motion jumps there. */
export function useGlide(target: number, { ms = 1200, delay = 0, from = target } = {}) {
  const reduceMotion = useReduceMotion();
  const value = useSharedValue(reduceMotion ? target : from);
  useEffect(() => {
    value.set(
      reduceMotion
        ? target
        : withDelay(delay, withTiming(target, { duration: ms, easing: Easing.inOut(Easing.cubic) })),
    );
  }, [target, ms, delay, reduceMotion, value]);
  return value;
}
