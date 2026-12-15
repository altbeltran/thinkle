import { ChevronRight, Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { GameDefinition } from '@/games/registry';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic } from '@/lib/feedback';
import { colors, fonts, palette, radius, shadows, spacing } from '@/theme/tokens';
import { GameArt } from './game/GameArt';
import { AppText } from './ui/AppText';
import { Bouncy } from './ui/Bouncy';

export interface GameCardProps {
  game: GameDefinition;
  onPress: () => void;
  best?: number;
  /** "tile" = grid card, "row" = full-width list row. */
  layout?: 'tile' | 'row';
  badge?: string;
}

export function GameCard({ game, onPress, best, layout = 'row', badge }: GameCardProps) {
  const hue = palette[game.hue];
  const reduceMotion = useReduceMotion();
  const tilt = useSharedValue(0);
  const wiggle = () => {
    if (reduceMotion) return;
    // The game's picture gives a happy little wiggle as you press it.
    tilt.value = withSequence(
      withTiming(-9, { duration: 70 }),
      withTiming(8, { duration: 90 }),
      withSpring(0, { damping: 5, stiffness: 260 }),
    );
  };
  const artStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.value}deg` }] }));
  const a11y = `${game.name}. ${game.tagline}. Skill: ${game.skill}.${best ? ` Best score ${best}.` : ''}${badge ? ` ${badge}.` : ''}`;

  if (layout === 'tile') {
    return (
      <Bouncy
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityHint="Opens the game"
        onPressIn={wiggle}
        onPress={() => {
          haptic('tap');
          onPress();
        }}
        style={[styles.tile, shadows.soft, { borderColor: hue.base + '66' }]}>
        <View style={[styles.tileTop, { backgroundColor: hue.soft }]}>
          <Animated.View style={artStyle}>
            <GameArt id={game.id} size={64} />
          </Animated.View>
          {badge ? <Badge text={badge} color={hue.deep} /> : null}
        </View>
        <View style={styles.tileBody}>
          <AppText variant="subheading" numberOfLines={1} style={{ fontFamily: fonts.heavy }}>
            {game.name}
          </AppText>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={2}>
            {game.tagline}
          </AppText>
          <View style={[styles.skill, { backgroundColor: hue.soft }]}>
            <AppText variant="caption" color={hue.deep} style={{ fontFamily: fonts.heavy, fontSize: 12 }}>
              {game.skill}
            </AppText>
          </View>
        </View>
      </Bouncy>
    );
  }

  return (
    <Bouncy
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint="Opens the game"
      onPressIn={wiggle}
      onPress={() => {
        haptic('tap');
        onPress();
      }}
      style={[styles.row, shadows.soft, { borderColor: hue.base + '66' }]}>
      <Animated.View style={artStyle}>
        <GameArt id={game.id} size={52} />
      </Animated.View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}>
          <AppText variant="subheading" numberOfLines={1} style={{ fontFamily: fonts.heavy }}>
            {game.name}
          </AppText>
          {badge ? <Badge text={badge} color={hue.deep} inline /> : null}
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          {game.tagline}
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 }}>
          <View style={[styles.skill, { backgroundColor: hue.soft, marginTop: 0 }]}>
            <AppText variant="caption" color={hue.deep} style={{ fontFamily: fonts.heavy, fontSize: 12 }}>
              {game.skill}
            </AppText>
          </View>
          {best ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Trophy size={14} color={palette.sunshine.deep} strokeWidth={2.5} />
              <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
                Best {best}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      <View style={[styles.chevron, { backgroundColor: hue.soft }]}>
        <ChevronRight size={20} color={hue.deep} strokeWidth={3} />
      </View>
    </Bouncy>
  );
}

function Badge({ text, color, inline }: { text: string; color: string; inline?: boolean }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }, !inline && styles.badgeFloating]}>
      <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy, fontSize: 11, lineHeight: 14 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingVertical: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.sm,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  tileTop: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md },
  tileBody: { padding: spacing.sm, paddingTop: spacing.xs, gap: 2 },
  skill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginTop: 6,
  },
  chevron: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  badgeFloating: { position: 'absolute', top: 8, right: 8 },
});
