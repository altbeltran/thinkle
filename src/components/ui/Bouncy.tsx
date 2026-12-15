import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface BouncyProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode | ((state: PressableStateCallbackType) => ReactNode);
  /** How far it squishes while held (default 0.95). */
  scaleTo?: number;
}

/**
 * A Pressable that squishes when held and springs back with a tiny overshoot,
 * so every tap feels physical. Reduced motion keeps a small, instant press-in.
 */
export function Bouncy({ style, scaleTo = 0.95, onPressIn, onPressOut, disabled, ...rest }: BouncyProps) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        // Reduced motion: an instant, small press-in with no spring.
        scale.set(reduceMotion ? Math.max(scaleTo, 0.97) : withTiming(scaleTo, { duration: 90 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(reduceMotion ? 1 : withSpring(1, { damping: 8, stiffness: 340, mass: 0.6 }));
        onPressOut?.(e);
      }}
      style={[style, animated]}
    />
  );
}
