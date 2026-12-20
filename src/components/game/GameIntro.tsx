import { ChevronLeft, Lightbulb, Play, Sparkles, Trophy } from 'lucide-react-native';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { GameDefinition } from '@/games/registry';
import { RUSH_START_MS } from '@/games/rush';
import { isRecordMode, type Difficulty, type GameMode } from '@/games/types';
import { goHome } from '@/lib/navigation';
import { LEVEL_REWARDS } from '@/progression/abilities';
import { levelFromXp } from '@/progression/levels';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, shadows, spacing } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';

const RUSH_DIFFICULTY_NOTE: Record<Difficulty, string> = {
  easy: 'Easy gives the biggest refills.',
  medium: 'Medium refills a bit less.',
  hard: 'Hard refills the least and holds the least time.',
};

export interface GameIntroProps {
  game: GameDefinition;
  mode: GameMode;
  difficulty: Difficulty;
  onDifficultyChange: (d: Difficulty) => void;
  onStart: () => void;
}

export function GameIntro({ game, mode, difficulty, onDifficultyChange, onStart }: GameIntroProps) {
  const stats = useProgress((s) => s.stats[game.id]);
  const xp = useProgress((s) => s.xp);
  // Latest version of each ability you own (an upgrade replaces the original's name).
  const owned = Object.values(
    Object.fromEntries(
      LEVEL_REWARDS.filter((r) => r.level <= levelFromXp(xp).level).map((r) => [r.ability, r] as const),
    ),
  );
  const hue = palette[game.hue];
  const best = isRecordMode(mode) ? (stats?.bestScore[mode] ?? 0) : null;

  return (
    <Screen
      background={hue.soft}
      decorated={false}
      footer={
        <Button
          label="Start"
          icon={Play}
          hue={game.hue}
          size="lg"
          onPress={onStart}
          fullWidth
          accessibilityHint="Starts a 3 second countdown"
        />
      }>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : goHome())}
          hitSlop={8}
          style={({ pressed }) => [styles.back, shadows.soft, pressed && { opacity: 0.7 }]}>
          <ChevronLeft size={26} color={colors.text} strokeWidth={2.8} />
        </Pressable>
        <View style={[styles.art, shadows.soft]}>
          <GameArt id={game.id} size={64} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="heading" numberOfLines={1} style={{ fontFamily: fonts.black }}>
            {game.name}
          </AppText>
          <AppText variant="label" color={hue.deep} numberOfLines={2}>
            {game.tagline}
          </AppText>
        </View>
      </View>

      <Card style={{ gap: spacing.sm }}>
        <AppText variant="heading">How to play</AppText>
        {game.howToPlay.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={[styles.stepNum, { backgroundColor: hue.base }]}>
              <AppText variant="label" color={colors.text} style={{ fontFamily: fonts.black }}>
                {i + 1}
              </AppText>
            </View>
            <AppText style={{ flex: 1 }}>{step}</AppText>
          </View>
        ))}
        {game.tip ? (
          <View style={[styles.tip, { backgroundColor: palette.sunshine.soft }]}>
            <Lightbulb size={18} color={palette.sunshine.deep} />
            <AppText variant="caption" color={palette.sunshine.deep} style={{ flex: 1, fontFamily: fonts.bold }}>
              {game.tip}
            </AppText>
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Rush</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {`Start with ${RUSH_START_MS / 1000} seconds. Right answers add time back, but each refill is a little smaller than the last, and the clock speeds up as you level up. ${RUSH_DIFFICULTY_NOTE[difficulty]} How long can you last?`}
          </AppText>
          {owned.length > 0 ? (
            <Pressable
              onPress={() => router.push('/rewards')}
              accessibilityRole="button"
              accessibilityLabel={`Your abilities: ${owned.map((r) => r.title).join(', ')}. See all level rewards.`}
              style={[styles.abilities, { backgroundColor: palette.grape.soft }]}>
              <Sparkles size={16} color={palette.grape.deep} />
              <AppText variant="caption" color={palette.grape.deep} style={{ flex: 1, fontFamily: fonts.bold }}>
                {`Your abilities: ${owned.map((r) => r.title).join(' · ')}`}
              </AppText>
            </Pressable>
          ) : null}
        </View>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Difficulty</AppText>
          <Segmented<Difficulty>
            label="Difficulty"
            value={difficulty}
            onChange={onDifficultyChange}
            hue={game.hue}
            options={[
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ]}
          />
        </View>
        {best !== null ? (
          <View style={styles.best}>
            <Trophy size={18} color={palette.sunshine.deep} />
            <AppText variant="label" color={colors.textMuted}>
              {best > 0 ? `Your best for this round: ${best}` : 'No record yet — set your first one!'}
            </AppText>
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  abilities: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: spacing.xs,
    borderRadius: radius.md,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  art: { backgroundColor: colors.surface, borderRadius: 22, padding: 4 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: -1 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.sm, borderRadius: radius.md },
  best: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
