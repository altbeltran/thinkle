import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';
import { palette } from '@/theme/tokens';
import { Sparkle } from './Backdrop';

const COLORS = [palette.sunshine.base, palette.coral.base, palette.sky.base, palette.lavender.base];
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + Math.cos(a) * 38, y: 50 + Math.sin(a) * 38, star: i % 2 === 0, color: COLORS[i % COLORS.length] };
});

/**
 * A quick ring of stars that pops out from behind something: a right answer, or a tap on Mo.
 * Change `trigger` to play it. It is one picture that grows and fades, so it costs little
 * during a game, and it is left out entirely with reduced motion.
 */
export function SparkBurst({ trigger, size = 150 }: { trigger: number; size?: number }) {
  const reduceMotion = useReduceMotion();
  if (reduceMotion || !trigger) return null;
  return <Burst key={trigger} size={size} />;
}

function Burst({ size }: { size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.5 ? 1 : 2 - t.value * 2,
    transform: [{ scale: 0.35 + t.value * 0.75 }, { rotate: `${t.value * 24}deg` }],
  }));
  return (
    <View
      pointerEvents="none"
      style={styles.wrap}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Animated.View style={[{ width: size, height: size }, style]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {RAYS.map((r, i) =>
            r.star ? (
              <Sparkle key={i} x={r.x} y={r.y} size={9} color={r.color} />
            ) : (
              <Circle key={i} cx={r.x} cy={r.y} r={3.2} fill={r.color} />
            ),
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
