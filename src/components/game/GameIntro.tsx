import { ChevronLeft, Flame, Lightbulb, Play, Sparkles, Trophy } from 'lucide-react-native';
import { router } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import type { GameDefinition } from '@/games/registry';
import { RUSH_START_MS } from '@/games/rush';
import { isRecordMode, type Difficulty, type GameMode } from '@/games/types';
import { tapFeedback } from '@/lib/feedback';
import { goHome } from '@/lib/navigation';
import { LEVEL_REWARDS } from '@/progression/abilities';
import { levelFromXp } from '@/progression/levels';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { Bob } from '../ui/Bob';
import { Bouncy } from '../ui/Bouncy';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Chunky } from '../ui/Chunky';
import { Screen } from '../ui/Screen';
import { GameArt } from './GameArt';

const LEVELS: { value: Difficulty; label: string; flames: number; note: string }[] = [
  { value: 'easy', label: 'Easy', flames: 1, note: 'Right answers win back the most time.' },
  { value: 'medium', label: 'Medium', flames: 2, note: 'Right answers win back a bit less time.' },
  { value: 'hard', label: 'Hard', flames: 3, note: 'Right answers win back the least time.' },
];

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

  // On short phones the picture sits beside the name, so the difficulty shows without scrolling.
  const short = useWindowDimensions().height < 700;
  const note = LEVELS.find((l) => l.value === difficulty)!.note;

  return (
    <Screen
      background={hue.soft}
      decorated={false}
      contentStyle={{ gap: short ? spacing.sm : spacing.md }}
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
      <View style={styles.top}>
        <Chunky
          color={colors.surface}
          edge={colors.border}
          depth={4}
          corner={24}
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : goHome())}
          hitSlop={8}
          faceStyle={styles.back}>
          <ChevronLeft size={26} color={colors.text} strokeWidth={2.8} />
        </Chunky>
        {best !== null ? (
          <View style={styles.best}>
            <Trophy size={18} color={palette.sunshine.deep} fill={palette.sunshine.base} />
            <AppText variant="label" style={{ fontFamily: fonts.black }}>
              {best > 0 ? `Best ${best}` : 'No record yet'}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={[styles.hero, short && styles.heroRow]}>
        <Bob by={6} duration={1100}>
          <View style={[styles.art, { borderColor: hue.base }, short && { borderRadius: 24 }]}>
            <GameArt id={game.id} size={short ? 58 : 104} />
          </View>
        </Bob>
        <View style={short ? { flex: 1 } : { alignItems: 'center', marginTop: spacing.xs }}>
          <AppText variant={short ? 'heading' : 'display'} center={!short} style={{ fontFamily: fonts.black }}>
            {game.name}
          </AppText>
          <AppText variant={short ? 'label' : 'subheading'} center={!short} color={hue.deep}>
            {game.tagline}
          </AppText>
        </View>
      </View>

      <Card style={{ gap: spacing.xs }}>
        {game.howToPlay.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={[styles.stepNum, { backgroundColor: hue.base }]}>
              <AppText variant="label" style={{ fontFamily: fonts.black }}>
                {i + 1}
              </AppText>
            </View>
            <AppText variant="label" style={{ flex: 1 }}>
              {step}
            </AppText>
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

      <View style={{ gap: spacing.xs }}>
        <View style={styles.levels} accessibilityRole="radiogroup" accessibilityLabel="Difficulty">
          {LEVELS.map((l) => {
            const selected = l.value === difficulty;
            return (
              <Chunky
                key={l.value}
                color={selected ? hue.deep : colors.surface}
                edge={selected ? undefined : colors.border}
                outline={selected ? hue.deep : colors.border}
                accessibilityRole="radio"
                accessibilityLabel={`${l.label}. ${l.note}`}
                accessibilityState={{ selected, checked: selected }}
                onPress={() => onDifficultyChange(l.value)}
                style={{ flex: 1 }}
                faceStyle={styles.level}>
                <View style={{ flexDirection: 'row' }}>
                  {Array.from({ length: l.flames }, (_, i) => (
                    <Flame
                      key={i}
                      size={18}
                      color={selected ? '#FFFFFF' : palette.peach.deep}
                      fill={palette.peach.base}
                      strokeWidth={2.2}
                    />
                  ))}
                </View>
                <AppText variant="label" color={selected ? '#FFFFFF' : colors.text} style={{ fontFamily: fonts.black }}>
                  {l.label}
                </AppText>
              </Chunky>
            );
          })}
        </View>
        <AppText variant="caption" center>
          {short ? note : `You start with ${RUSH_START_MS / 1000} seconds, and the clock speeds up. ${note}`}
        </AppText>
      </View>

      {owned.length > 0 ? (
        <Bouncy
          scaleTo={0.97}
          onPress={() => {
            tapFeedback();
            router.push('/rewards');
          }}
          accessibilityRole="button"
          accessibilityLabel={`Your abilities: ${owned.map((r) => r.title).join(', ')}. See all level rewards.`}
          style={styles.abilities}>
          <Sparkles size={16} color={palette.grape.deep} />
          <AppText variant="caption" color={palette.grape.deep} style={{ flexShrink: 1, fontFamily: fonts.heavy }}>
            {`Your abilities: ${owned.map((r) => r.title).join(' · ')}`}
          </AppText>
        </Bouncy>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 48, height: 46, alignItems: 'center', justifyContent: 'center' },
  best: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.sunshine.base,
    backgroundColor: colors.surface,
  },
  hero: { alignItems: 'center' },
  heroRow: { flexDirection: 'row', gap: spacing.sm },
  art: { backgroundColor: colors.surface, borderRadius: 38, borderWidth: 4, padding: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.sm, borderRadius: radius.md },
  levels: { flexDirection: 'row', gap: spacing.xs },
  level: { alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: spacing.xs },
  abilities: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: palette.grape.soft,
  },
});
