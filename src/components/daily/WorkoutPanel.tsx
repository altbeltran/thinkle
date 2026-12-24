import { Check, Gift, Play, Shuffle } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { AppText } from '@/components/ui/AppText';
import { Bob } from '@/components/ui/Bob';
import { Bouncy } from '@/components/ui/Bouncy';
import { Chunky } from '@/components/ui/Chunky';
import { getGame, randomGameId } from '@/games/registry';
import type { GameId } from '@/games/types';
import { tapFeedback } from '@/lib/feedback';
import { openGame } from '@/lib/navigation';
import { WORKOUT_BONUS_XP, dailyWorkout, dateKey } from '@/progression/daily';
import { dailyFor } from '@/progression/profile';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

/** Today's three games and how far along they are. */
export function useTodaysWorkout() {
  const profile = useProgress();
  const today = dateKey(new Date());
  const games = dailyWorkout(today);
  const daily = dailyFor(profile, today);
  const done = games.filter((id) => daily.workoutDone.includes(id));
  return { games, done, next: games.find((id) => !done.includes(id)), bonusClaimed: daily.workoutBonusClaimed };
}

/** Today's workout: a path of three games with a present at the end, and a button for the next one. */
export function WorkoutPanel() {
  const { games, done, next, bonusClaimed } = useTodaysWorkout();
  const nextGame = next ? getGame(next)! : null;
  return (
    <View style={styles.panel}>
      <View>
        <View style={styles.trail} />
        <View style={styles.steps}>
          {games.map((id) => (
            <Step key={id} id={id} state={done.includes(id) ? 'done' : id === next ? 'next' : 'later'} />
          ))}
          <View
            style={styles.step}
            accessible
            accessibilityLabel={
              bonusClaimed
                ? `Workout bonus earned: ${WORKOUT_BONUS_XP} XP`
                : `Finish all ${games.length} for ${WORKOUT_BONUS_XP} bonus XP and some of every resource`
            }>
            <View style={[styles.art, styles.reward]}>
              {bonusClaimed ? (
                <Check size={26} color={palette.sunshine.deep} strokeWidth={3.2} />
              ) : (
                <Gift size={26} color={palette.sunshine.deep} strokeWidth={2.4} />
              )}
            </View>
            <AppText variant="caption" color="#FFFFFF" style={styles.name}>
              {`+${WORKOUT_BONUS_XP} XP`}
            </AppText>
          </View>
        </View>
      </View>
      <Chunky
        color={palette.sunshine.base}
        depth={6}
        accessibilityLabel={nextGame ? `Play ${nextGame.name}` : 'Surprise me'}
        accessibilityHint={
          nextGame ? `Today’s workout, game ${done.length + 1} of ${games.length}` : 'Opens a random game'
        }
        onPress={() => openGame(next ?? randomGameId())}
        faceStyle={styles.play}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" numberOfLines={1} style={styles.kicker}>
            {nextGame ? `Today’s workout · ${done.length + 1} of ${games.length}` : 'Workout done!'}
          </AppText>
          <AppText variant="heading" numberOfLines={1} style={{ fontFamily: fonts.black }}>
            {nextGame ? `Play ${nextGame.name}` : 'Surprise me'}
          </AppText>
        </View>
        <View style={styles.playIcon}>
          {nextGame ? (
            <Play size={22} color="#FFFFFF" fill="#FFFFFF" />
          ) : (
            <Shuffle size={22} color="#FFFFFF" strokeWidth={2.8} />
          )}
        </View>
      </Chunky>
    </View>
  );
}

/** One of the three games. Each can also be opened directly. */
function Step({ id, state }: { id: GameId; state: 'done' | 'next' | 'later' }) {
  const game = getGame(id)!;
  return (
    <Bouncy
      scaleTo={0.92}
      style={styles.step}
      accessibilityRole="button"
      accessibilityLabel={`${game.name}, ${state === 'done' ? 'done' : state === 'next' ? 'up next' : 'not played yet'}`}
      accessibilityHint="Opens the game"
      onPress={() => {
        tapFeedback();
        openGame(id);
      }}>
      <Bob by={state === 'next' ? 5 : 0} style={[styles.art, state === 'next' && styles.next]}>
        <GameArt id={id} size={34} />
        {state === 'done' ? (
          <View style={styles.tick}>
            <Check size={12} color="#FFFFFF" strokeWidth={3.5} />
          </View>
        ) : null}
      </Bob>
      <AppText variant="caption" center color="#FFFFFF" numberOfLines={2} style={styles.name}>
        {game.name}
      </AppText>
    </Bouncy>
  );
}

/** Size of each icon box in the path. */
const ART = 48;

const styles = StyleSheet.create({
  panel: { gap: spacing.sm, padding: spacing.sm, backgroundColor: palette.lavender.deep, borderRadius: radius.xl },
  steps: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxs },
  trail: {
    position: 'absolute',
    left: '12%',
    right: '12%',
    top: ART / 2 - 2,
    borderTopWidth: 4,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.45)',
  },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  art: {
    width: ART,
    height: ART,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  next: { borderColor: palette.sunshine.base },
  name: { fontFamily: fonts.heavy, lineHeight: 16 },
  reward: { backgroundColor: palette.sunshine.soft, borderColor: palette.sunshine.base },
  tick: {
    position: 'absolute',
    right: -8,
    top: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.mint.deep,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  kicker: { fontFamily: fonts.heavy, lineHeight: 16 },
  playIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.lavender.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
