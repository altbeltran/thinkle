import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DuelCard } from '@/components/duel/DuelCard';
import { GameCard } from '@/components/GameCard';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { PopIn } from '@/components/ui/PopIn';
import { Screen } from '@/components/ui/Screen';
import { GAMES, type Skill } from '@/games/registry';
import { haptic } from '@/lib/feedback';
import { openGame } from '@/lib/navigation';
import { dailyChallenge, dailyWorkout, dateKey } from '@/progression/daily';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, spacing, tabBarSpace } from '@/theme/tokens';

const FILTERS: ('All' | Skill)[] = ['All', 'Colors', 'Focus', 'Math', 'Memory', 'Logic', 'Speed'];

export default function Games() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const stats = useProgress((s) => s.stats);
  const today = dateKey(new Date());
  const workout = dailyWorkout(today);
  const challengeId = dailyChallenge(today).gameId;
  const list = GAMES.filter((g) => filter === 'All' || g.skill === filter);

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      <AppText variant="title">Games</AppText>

      <DuelCard />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        accessibilityRole="radiogroup"
        accessibilityLabel="Filter games by skill">
        {FILTERS.map((f) => {
          const selected = f === filter;
          return (
            <Bouncy
              key={f}
              scaleTo={0.9}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              onPress={() => {
                haptic('tap');
                setFilter(f);
              }}
              style={[styles.filter, selected && styles.filterSelected]}>
              <AppText
                variant="label"
                color={selected ? '#FFFFFF' : colors.textMuted}
                style={{ fontFamily: selected ? fonts.heavy : fonts.bold }}>
                {f}
              </AppText>
            </Bouncy>
          );
        })}
      </ScrollView>

      <View style={{ gap: spacing.xs }}>
        {list.map((g, i) => {
          const s = stats[g.id];
          const best = s ? Math.max(s.bestScore.timed30, s.bestScore.timed60, s.bestScore.rush ?? 0) : undefined;
          const badge =
            g.id === challengeId ? 'Challenge' : workout.includes(g.id) ? 'Workout' : !s ? 'New' : undefined;
          return (
            <PopIn key={g.id} delay={i * 55}>
              <GameCard game={g} best={best || undefined} badge={badge} onPress={() => openGame(g.id)} />
            </PopIn>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { gap: spacing.xs, paddingVertical: 2 },
  filter: {
    minHeight: 40,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filterSelected: { backgroundColor: palette.sky.deep, borderColor: palette.sky.deep },
});
