import { Flame, Snowflake, Star, Timer, X, Zap } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { formatRate } from '@/games/rush';
import { formatClock } from '@/games/timer';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius, shadows, spacing, type Hue } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { ProgressBar } from '../ui/ProgressBar';

/** A short-lived number that floats away from the HUD (e.g. "+30" or "+3s"). */
export interface HudPop {
  id: number;
  text: string;
  /** Time was taken away, not added. */
  loss?: boolean;
}

export interface HudProps {
  hue: Hue;
  remainingMs: number | null;
  durationMs: number | null;
  elapsedMs: number;
  score: number;
  streak: number;
  multiplier: number;
  scorePop: HudPop | null;
  timePop: HudPop | null;
  /** Rush mode: how fast the clock drains. A badge at the end of the time bar shows it once it's above 1×. */
  rate?: number;
  /** Rush: the clock is stopped by Freeze. */
  frozen?: boolean;
  /** Ability buttons shown beside the time bar (Rush rounds). */
  abilities?: React.ReactNode;
  onClose: () => void;
}

const COMBO_COLORS: Record<number, string> = {
  2: palette.peach.deep,
  3: palette.coral.deep,
  4: palette.grape.deep,
};

export function Hud({
  hue,
  remainingMs,
  durationMs,
  elapsedMs,
  score,
  streak,
  multiplier,
  scorePop,
  timePop,
  rate = 1,
  frozen = false,
  abilities,
  onClose,
}: HudProps) {
  const reduceMotion = useReduceMotion();
  const timed = remainingMs !== null && durationMs !== null;
  const low = timed && remainingMs <= 5000;
  const secondsLeft = timed ? Math.ceil(remainingMs / 1000) : 0;

  // Score pill bumps whenever points land.
  const scoreScale = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || score === 0) return;
    scoreScale.value = withSequence(withTiming(1.14, { duration: 90 }), withSpring(1, { damping: 8, stiffness: 260 }));
  }, [score, reduceMotion, scoreScale]);

  // Timer pill pulses each second near the end, and when bonus time is added.
  const lowPulse = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !low || secondsLeft <= 0) return;
    lowPulse.value = withSequence(withTiming(1.12, { duration: 110 }), withTiming(1, { duration: 220 }));
  }, [secondsLeft, low, reduceMotion, lowPulse]);
  const bonusPulse = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !timePop) return;
    bonusPulse.value = withSequence(withTiming(1.2, { duration: 120 }), withSpring(1, { damping: 7 }));
  }, [timePop, reduceMotion, bonusPulse]);

  const scoreStyle = useAnimatedStyle(() => ({ transform: [{ scale: scoreScale.value }] }));
  const timerStyle = useAnimatedStyle(() => ({ transform: [{ scale: lowPulse.value * bonusPulse.value }] }));

  return (
    <View style={{ gap: spacing.sm, zIndex: 5 }}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave game"
          onPress={onClose}
          hitSlop={8}
          style={({ pressed }) => [styles.iconBtn, shadows.soft, pressed && { opacity: 0.7 }]}>
          <X size={22} color={colors.text} strokeWidth={2.8} />
        </Pressable>

        <View>
          <Animated.View
            style={[styles.pill, { backgroundColor: low ? palette.peach.soft : colors.surface }, timerStyle]}
            accessible
            accessibilityLabel={
              timed
                ? `${secondsLeft} seconds left${frozen ? ', clock frozen' : ''}${rate > 1 ? `, clock speed ${formatRate(rate)}` : ''}`
                : `${Math.floor(elapsedMs / 1000)} seconds played`
            }>
            {frozen ? (
              <Snowflake size={18} color={palette.sky.deep} strokeWidth={2.6} />
            ) : (
              <Timer size={18} color={low ? palette.peach.deep : colors.textMuted} strokeWidth={2.6} />
            )}
            <AppText
              variant="subheading"
              color={low ? palette.peach.deep : colors.text}
              style={{ fontFamily: fonts.black, minWidth: 40 }}>
              {timed ? formatClock(remainingMs) : formatClock(elapsedMs, false)}
            </AppText>
          </Animated.View>
          {timePop && !reduceMotion ? (
            <FloatAway
              key={timePop.id}
              text={timePop.text}
              color={timePop.loss ? palette.coral.deep : colors.success}
            />
          ) : null}
        </View>

        <View style={{ marginLeft: 'auto' }}>
          <Animated.View
            style={[styles.pill, { backgroundColor: palette.sunshine.soft }, scoreStyle]}
            accessible
            accessibilityLabel={`Score ${score}${streak >= 2 ? `, ${streak} in a row` : ''}${
              multiplier > 1 ? `, combo times ${multiplier}` : ''
            }`}>
            <Star size={18} color={palette.sunshine.deep} fill={palette.sunshine.base} strokeWidth={2.2} />
            <AppText variant="subheading" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
              {score}
            </AppText>
            {streak >= 2 ? (
              <>
                <View style={styles.divider} />
                <Flame size={16} color={palette.peach.deep} strokeWidth={2.6} />
                <AppText variant="label" color={palette.peach.deep} style={{ fontFamily: fonts.black }}>
                  {streak}
                </AppText>
              </>
            ) : null}
          </Animated.View>
          {multiplier > 1 ? (
            <Animated.View
              key={multiplier}
              entering={reduceMotion ? undefined : ZoomIn.springify().damping(8)}
              style={[styles.badge, { backgroundColor: COMBO_COLORS[multiplier] ?? palette.grape.deep }]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
                {`×${multiplier}`}
              </AppText>
            </Animated.View>
          ) : null}
          {scorePop && !reduceMotion ? (
            <FloatAway key={scorePop.id} text={scorePop.text} color={palette.sunshine.deep} />
          ) : null}
        </View>
      </View>
      {timed ? (
        <View style={styles.barRow}>
          <View style={{ flex: 1 }}>
            <ProgressBar
              value={Math.min(1, remainingMs / durationMs)}
              hue={frozen ? 'sky' : low ? 'peach' : hue}
              height={10}
              label={frozen ? 'Time left, frozen' : 'Time left'}
              animate={false}
            />
          </View>
          {rate > 1 ? (
            // How fast the bar runs out. It stands here so that the clock never changes its size.
            <Animated.View
              key={rate}
              entering={reduceMotion ? undefined : ZoomIn.springify().damping(8)}
              style={styles.speed}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              <Zap size={13} color={palette.sky.deep} fill={palette.sky.deep} />
              <AppText variant="label" color={palette.sky.deep} style={{ fontFamily: fonts.black }}>
                {formatRate(rate)}
              </AppText>
            </Animated.View>
          ) : null}
          {abilities}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Rises out of the top of its pill and fades — clear of the other HUD pills in
 * every mode. Decorative only: the toast announces the same thing to screen readers.
 */
export function FloatAway({ text, color }: { text: string; color: string }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, { duration: 650 });
  }, [progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.5 ? 1 : 2 - progress.value * 2,
    transform: [{ translateY: 10 - progress.value * 16 }, { scale: 0.85 + progress.value * 0.25 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.float, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <AppText variant="subheading" color={color} style={{ fontFamily: fonts.black }}>
        {text}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  divider: { width: 1.5, height: 18, backgroundColor: palette.sunshine.base, marginHorizontal: 2 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  speed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 24,
    // Taller than the bar, without making its row taller
    marginVertical: -7,
    paddingHorizontal: 7,
    borderRadius: 12,
    backgroundColor: palette.sky.soft,
  },
  badge: {
    flexDirection: 'row',
    gap: 2,
    position: 'absolute',
    top: -11,
    right: -8,
    minWidth: 28,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  float: { position: 'absolute', bottom: '100%', left: -20, right: -20, alignItems: 'center' },
});
