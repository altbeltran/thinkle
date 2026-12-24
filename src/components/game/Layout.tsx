import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, radius, spacing } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { Scene, type SceneName } from './Scene';

/**
 * The play area of a game: it fills the room left under the top bar, so on tall phones the
 * scene grows and the answers sit near the thumbs instead of leaving the bottom empty.
 */
export function Round({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { short } = useCompactLayout();
  return <View style={[styles.round, { gap: short ? spacing.sm : spacing.md }, style]}>{children}</View>;
}

/**
 * The scene where a game happens. Bright colors pop on it.
 * Pass `roundKey` to animate each new question in.
 *
 * The panel stays mounted and only its opacity/scale animate: remounting it with a
 * layout (entering) animation pulls it out of the page flow on web, which let the
 * answer buttons slide up underneath it.
 */
export function Stage({
  children,
  scene = 'sky',
  style,
  roundKey,
  onLayout,
}: {
  children: ReactNode;
  scene?: SceneName;
  style?: StyleProp<ViewStyle>;
  roundKey?: number;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const reduceMotion = useReduceMotion();
  const { short } = useCompactLayout();
  const appear = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !roundKey) return;
    appear.set(0);
    appear.set(withTiming(1, { duration: 220 }));
  }, [roundKey, reduceMotion, appear]);
  const appearStyle = useAnimatedStyle(() => ({
    opacity: 0.2 + appear.get() * 0.8,
    transform: [{ scale: 0.95 + appear.get() * 0.05 }, { translateY: (1 - appear.get()) * 6 }],
  }));
  return (
    <View style={[styles.stage, short && styles.stageShort, style]} onLayout={onLayout}>
      {/* Only the scene is cut to the panel's shape, so a dragged card can leave it. */}
      <View style={styles.clip}>
        <Scene name={scene} />
      </View>
      <Animated.View style={[styles.content, short && styles.contentShort, appearStyle]}>{children}</Animated.View>
    </View>
  );
}

/**
 * How tall the scene really is, so what is in it can grow on big phones and stay small in a
 * battle. Zero until the first measurement.
 */
export function useStageHeight(): [number, (e: LayoutChangeEvent) => void] {
  const [height, setHeight] = useState(0);
  return [height, useCallback((e: LayoutChangeEvent) => setHeight(Math.round(e.nativeEvent.layout.height)), [])];
}

/** Question line above the stage. */
export function Prompt({ children }: { children: ReactNode }) {
  return (
    <AppText variant="heading" center accessibilityLiveRegion="polite">
      {children}
    </AppText>
  );
}

/** Answers in two columns. On small phones they sit in one row, which leaves more room for the scene. */
export function OptionGrid({ children, columns: wanted }: { children: ReactNode[]; columns?: number }) {
  const { short } = useCompactLayout();
  const columns = wanted ?? (short && children.length <= 4 ? children.length : 2);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < children.length; i += columns) rows.push(children.slice(i, i + columns));
  const gap = columns > 3 ? spacing.xs : spacing.sm;
  return (
    <View style={{ gap }}>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap }}>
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
  round: { flexGrow: 1 },
  stage: { flexGrow: 1, minHeight: 170, maxHeight: 460, borderRadius: radius.xl, backgroundColor: colors.stage },
  /** Small phones: a shorter panel so the answers stay on screen. */
  stageShort: { minHeight: 120 },
  clip: { ...StyleSheet.absoluteFill, borderRadius: radius.xl, overflow: 'hidden' },
  content: { flexGrow: 1, padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  contentShort: { padding: spacing.sm },
});
