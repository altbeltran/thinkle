import { Pointer } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { palette } from '@/theme/tokens';

const HAND = 46;

/** A hand that taps on the thing to try next. It never gets in the way of a finger. Still with reduced motion. */
export function TapHand({ style }: { style?: StyleProp<ViewStyle> }) {
  const reduceMotion = useReduceMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(t);
      t.set(0);
      return;
    }
    t.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1));
    return () => cancelAnimation(t);
  }, [reduceMotion, t]);
  // Down for a tap in the middle, with a ring that spreads out from the fingertip.
  const hand = useAnimatedStyle(() => {
    const press = Math.sin(t.get() * Math.PI);
    return { transform: [{ translateY: 10 - press * 10 }, { scale: 1 - press * 0.1 }] };
  });
  const ring = useAnimatedStyle(() => {
    const out = Math.max(0, t.get() * 2 - 1);
    return { opacity: out > 0 ? 1 - out : 0, transform: [{ scale: 0.4 + out * 1.1 }] };
  });
  return (
    <View
      pointerEvents="none"
      style={[styles.place, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.ring, ring]} />
      <Animated.View style={hand}>
        <Pointer size={HAND} color="#303047" fill="#FFFFFF" strokeWidth={1.8} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', width: HAND, height: HAND, zIndex: 5 },
  ring: {
    position: 'absolute',
    left: -6,
    top: -14,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: palette.coral.base,
  },
});
