import { router } from 'expo-router';
import { Dices, ListChecks, Sparkles, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ChallengeCard } from '@/components/daily/ChallengeCard';
import { WorkoutPanel } from '@/components/daily/WorkoutPanel';
import { GameCard, GridTile } from '@/components/GameCard';
import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { PopIn } from '@/components/ui/PopIn';
import { Screen } from '@/components/ui/Screen';
import { GAMES, randomGameId, type Skill } from '@/games/registry';
import { openGame } from '@/lib/navigation';
import { dailyChallenge, dailyWorkout, dateKey } from '@/progression/daily';
import { useHasPlus } from '@/store/entitlements';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, spacing, tabBarSpace } from '@/theme/tokens';

const FILTERS: ('All' | Skill)[] = ['All', 'Colors', 'Focus', 'Math', 'Memory', 'Logic'];

/** Everything there is to play on your own: today's workout and challenge, then every game. */
export default function PlayTab() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const stats = useProgress((s) => s.stats);
  const plus = useHasPlus();
  const today = dateKey(new Date());
  const workout = dailyWorkout(today);
  const challengeId = dailyChallenge(today).gameId;

  const tiles = GAMES.filter((g) => filter === 'All' || g.skill === filter).map((g) => {
    const s = stats[g.id];
    const best = s ? Math.max(s.bestScore.timed30, s.bestScore.timed60, s.bestScore.rush ?? 0) : undefined;
    const badge = g.id === challengeId ? 'Challenge' : workout.includes(g.id) ? 'Workout' : !s ? 'New' : undefined;
    return {
      id: g.id,
      tile: <GameCard game={g} best={best || undefined} badge={badge} onPress={() => openGame(g.id)} />,
    };
  });
  const extras =
    filter === 'All'
      ? [
          {
            id: 'surprise',
            tile: (
              <GridTile
                hue="lavender"
                name="Surprise me"
                art={<ExtraArt icon={Dices} />}
                label="Surprise me. Opens a random game."
                onPress={() => openGame(randomGameId())}>
                <AppText variant="caption" style={styles.small}>
                  Any game
                </AppText>
              </GridTile>
            ),
          },
          {
            id: 'workout',
            tile: (
              <GridTile
                hue="sky"
                name="My workout"
                art={<ExtraArt icon={ListChecks} />}
                label={`My workout. Your favorite games, back to back.${plus ? '' : ' Part of Thinkle Plus.'}`}
                onPress={() => router.push('/my-workout')}>
                <View style={styles.plus}>
                  {plus ? null : <Sparkles size={12} color={colors.text} strokeWidth={2.8} />}
                  <AppText variant="caption" style={styles.small}>
                    {plus ? 'Your picks' : 'Plus'}
                  </AppText>
                </View>
              </GridTile>
            ),
          },
        ]
      : [];

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      <AppText variant="title">Play</AppText>

      <WorkoutPanel />
      <ChallengeCard />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        accessibilityRole="radiogroup"
        accessibilityLabel="Filter games by skill">
        {FILTERS.map((f) => {
          const selected = f === filter;
          return (
            <Chunky
              key={f}
              color={selected ? palette.sky.deep : colors.surface}
              edge={selected ? undefined : colors.border}
              outline={selected ? undefined : colors.border}
              depth={3}
              corner={radius.pill}
              accessibilityRole="radio"
              accessibilityLabel={f}
              accessibilityState={{ selected, checked: selected }}
              onPress={() => setFilter(f)}
              faceStyle={styles.filter}>
              <AppText
                variant="label"
                color={selected ? '#FFFFFF' : colors.textMuted}
                style={{ fontFamily: selected ? fonts.heavy : fonts.bold }}>
                {f}
              </AppText>
            </Chunky>
          );
        })}
      </ScrollView>

      <View style={styles.grid}>
        {[...tiles, ...extras].map(({ id, tile }, i) => (
          <PopIn key={id} delay={i * 40} style={styles.cell}>
            {tile}
          </PopIn>
        ))}
      </View>
    </Screen>
  );
}

function ExtraArt({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View style={styles.extraArt}>
      <Icon size={32} color={palette.lavender.deep} strokeWidth={2.4} />
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { gap: spacing.xs, paddingVertical: 2 },
  filter: { minHeight: 40, paddingHorizontal: 16, justifyContent: 'center' },
  // Three across; the negative margin and matching padding make the gaps.
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, rowGap: 14 },
  cell: { width: '33.333%', paddingHorizontal: 5 },
  small: { fontFamily: fonts.heavy, lineHeight: 16 },
  plus: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  extraArt: {
    width: 54,
    height: 54,
    margin: 2,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
