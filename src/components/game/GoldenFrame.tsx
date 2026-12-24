import { Star } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { fonts, palette, radius } from '@/theme/tokens';
import { AppText } from '../ui/AppText';

/** Lets the last answer finish before the frame lights up around the next question. */
const LIGHT_UP_MS = 450;

/** A golden border and a "×2" badge around the play area while a golden question is up. */
export function GoldenFrame({ on, children }: { on: boolean; children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const shown = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) shown.set(on ? 1 : 0);
    else shown.set(on ? withDelay(LIGHT_UP_MS, withSpring(1, { damping: 11 })) : withTiming(0, { duration: 160 }));
    if (!on) return;
    const id = setTimeout(() => playSound('golden'), LIGHT_UP_MS);
    return () => clearTimeout(id);
  }, [on, reduceMotion, shown]);
  const frame = useAnimatedStyle(() => ({ opacity: Math.min(1, shown.get()) }));
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: 0.6 + shown.get() * 0.4 }] }));
  return (
    <View style={styles.wrap}>
      {children}
      <Animated.View pointerEvents="none" style={[styles.frame, frame]}>
        <Animated.View style={[styles.badge, badge]} accessible={on} accessibilityLiveRegion="polite">
          {on ? (
            <>
              <Star size={14} color={palette.sunshine.deep} fill={palette.sunshine.deep} />
              <AppText variant="caption" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
                Golden ×2
              </AppText>
            </>
          ) : null}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1 },
  frame: {
    ...StyleSheet.absoluteFill,
    margin: -7,
    borderRadius: radius.xl + 6,
    borderWidth: 4,
    borderColor: palette.sunshine.base,
    boxShadow: `0px 0px 16px 2px ${palette.sunshine.base}`,
  },
  badge: {
    position: 'absolute',
    top: -13,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 24,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: palette.sunshine.base,
  },
});
