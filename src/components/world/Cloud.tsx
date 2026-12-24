import { useEffect } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';

export interface CloudProps {
  left: `${number}%`;
  top: number;
  width: number;
  /** One drift across and back, in ms. */
  duration?: number;
  opacity?: number;
}

/** A soft cloud that drifts slowly from side to side. Still with reduced motion. */
export function Cloud({ left, top, width, duration = 9000, opacity = 0.9 }: CloudProps) {
  const reduceMotion = useReduceMotion();
  const t = useSharedValue(0.5);
  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(t);
      t.value = 0.5;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [reduceMotion, duration, t]);
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: (t.value - 0.5) * 28 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, opacity }, drift]}>
      <Svg width={width} height={width * 0.5} viewBox="0 0 100 50">
        <Path d="M22 46 C6 46 4 28 18 26 C18 12 38 6 46 16 C54 4 76 8 76 24 C94 22 96 46 78 46 Z" fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}
