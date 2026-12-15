import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { Sparkle } from '../ui/Backdrop';

/**
 * Dark, starry panel where game prompts appear. Bright colors pop on it.
 * Pass `roundKey` to animate each new question in.
 *
 * The panel stays mounted and only its opacity/scale animate: remounting it with a
 * layout (entering) animation pulls it out of the page flow on web, which let the
 * answer buttons slide up underneath it.
 */
export function Stage({
  children,
  style,
  roundKey,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  roundKey?: number;
}) {
  const reduceMotion = useReduceMotion();
  const { short } = useCompactLayout();
  const appear = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !roundKey) return;
    appear.value = 0;
    appear.value = withTiming(1, { duration: 220 });
  }, [roundKey, reduceMotion, appear]);
  const appearStyle = useAnimatedStyle(() => ({
    opacity: 0.2 + appear.value * 0.8,
    transform: [{ scale: 0.95 + appear.value * 0.05 }, { translateY: (1 - appear.value) * 6 }],
  }));
  return (
    <Animated.View style={[styles.stage, short && styles.stageShort, style, appearStyle]}>
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice">
          <Sparkle x={24} y={24} size={6} color={palette.sunshine.base} />
          <Sparkle x={276} y={36} size={5} color={palette.lavender.base} />
          <Circle cx={262} cy={176} r={3} fill={palette.sky.base} opacity={0.6} />
          <Circle cx={40} cy={170} r={2.5} fill={palette.coral.base} opacity={0.6} />
          <Circle cx={150} cy={14} r={2} fill="#FFFFFF" opacity={0.4} />
        </Svg>
      </View>
      {children}
    </Animated.View>
  );
}

/** Question line above the stage. */
export function Prompt({ children }: { children: ReactNode }) {
  return (
    <AppText variant="heading" center accessibilityLiveRegion="polite">
      {children}
    </AppText>
  );
}

/** Two-column answer grid. */
export function OptionGrid({ children, columns = 2 }: { children: ReactNode[]; columns?: number }) {
  const rows: ReactNode[][] = [];
  for (let i = 0; i < children.length; i += columns) rows.push(children.slice(i, i + columns));
  return (
    <View style={{ gap: spacing.sm }}>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
          {row}
          {row.length < columns
            ? Array.from({ length: columns - row.length }, (_, j) => <View key={`pad-${j}`} style={{ flex: 1 }} />)
            : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: colors.stage,
    borderRadius: radius.xl,
    minHeight: 170,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  /** Small phones: a shorter panel so the answers stay on screen. */
  stageShort: { minHeight: 120, padding: spacing.md },
});
