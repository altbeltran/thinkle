import {
  Brain,
  Calculator,
  Calendar,
  Compass,
  Crown,
  Flame,
  Leaf,
  Lock,
  Medal,
  Rocket,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { haptic } from '@/lib/feedback';
import type { AchievementDef, AchievementIcon } from '@/progression/achievements';
import { colors, fonts, palette } from '@/theme/tokens';
import { AppText } from './ui/AppText';

export const ACHIEVEMENT_ICONS: Record<AchievementIcon, LucideIcon> = {
  sparkles: Sparkles,
  rocket: Rocket,
  medal: Medal,
  target: Target,
  flame: Flame,
  zap: Zap,
  compass: Compass,
  calendar: Calendar,
  brain: Brain,
  crown: Crown,
  leaf: Leaf,
  calculator: Calculator,
  star: Star,
  trophy: Trophy,
};

export function AchievementMedal({
  def,
  unlocked,
  size = 64,
}: {
  def: AchievementDef;
  unlocked: boolean;
  size?: number;
}) {
  const hue = palette[def.hue];
  const Icon = unlocked ? ACHIEVEMENT_ICONS[def.icon] : Lock;
  return (
    <View
      style={[
        styles.medal,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: unlocked ? hue.base : colors.surfaceMuted,
          borderColor: unlocked ? hue.deep + '55' : colors.border,
        },
      ]}>
      <View style={[styles.inner, { borderRadius: size / 2, borderColor: unlocked ? '#FFFFFF88' : 'transparent' }]} />
      <Icon size={size * 0.42} color={unlocked ? '#FFFFFF' : colors.textMuted} strokeWidth={2.4} />
    </View>
  );
}

export function AchievementBadge({
  def,
  unlocked,
  compact,
  size,
  selected,
  onSelect,
}: {
  def: AchievementDef;
  unlocked: boolean;
  compact?: boolean;
  /** Medal size; defaults to 56 compact / 64. */
  size?: number;
  /** Shows a highlight ring (e.g. the badge whose details are open). */
  selected?: boolean;
  onSelect?: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const spin = useSharedValue(0);
  const shake = useSharedValue(0);
  // A little toy: earned medals do a shiny flip when tapped, locked ones jiggle.
  const play = () => {
    if (reduceMotion) return;
    haptic('tap');
    if (unlocked) {
      spin.value = withSequence(
        withTiming(360, { duration: 650, easing: Easing.out(Easing.back(1.4)) }),
        withTiming(0, { duration: 0 }),
      );
    } else {
      shake.value = withSequence(
        withTiming(-5, { duration: 50 }),
        withTiming(5, { duration: 80 }),
        withTiming(-3, { duration: 70 }),
        withSpring(0, { damping: 6 }),
      );
    }
  };
  const medalStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 400 }, { rotateY: `${spin.value}deg` }, { translateX: shake.value }],
  }));

  return (
    <Pressable
      accessible
      accessibilityLabel={`${def.title}. ${def.description}. ${unlocked ? 'Unlocked' : 'Not unlocked yet'}`}
      onPress={() => {
        play();
        onSelect?.();
      }}
      accessibilityRole={onSelect ? 'button' : undefined}
      accessibilityState={onSelect ? { selected: !!selected } : undefined}
      style={[styles.badge, compact && { width: undefined, flex: 1 }]}>
      <Animated.View style={medalStyle}>
        <View style={[styles.ring, selected && { borderColor: palette[def.hue].base }]}>
          <AchievementMedal def={def} unlocked={unlocked} size={size ?? (compact ? 56 : 64)} />
        </View>
      </Animated.View>
      <AppText
        variant="caption"
        center
        numberOfLines={2}
        color={unlocked ? colors.text : colors.textMuted}
        style={{ fontFamily: fonts.heavy, fontSize: 12, lineHeight: 15 }}>
        {def.title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  medal: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  inner: { position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderWidth: 2 },
  badge: { width: 96, alignItems: 'center', gap: 6 },
  ring: { borderWidth: 3, borderColor: 'transparent', borderRadius: 999, padding: 2 },
});
