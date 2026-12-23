import { router } from 'expo-router';
import { Check, Flame, Gift, Play, Shuffle, Star, Swords, Trophy, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameArt } from '@/components/game/GameArt';
import { Mascot, type MascotMood } from '@/components/Mascot';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Bouncy } from '@/components/ui/Bouncy';
import { PopIn } from '@/components/ui/PopIn';
import { Screen } from '@/components/ui/Screen';
import { GAMES, getGame } from '@/games/registry';
import type { GameId } from '@/games/types';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound } from '@/lib/feedback';
import { openGame } from '@/lib/navigation';
import {
  CHALLENGE_BONUS_XP,
  WORKOUT_BONUS_XP,
  activeStreak,
  dailyChallenge,
  dailyWorkout,
  dateKey,
} from '@/progression/daily';
import { levelFromXp } from '@/progression/levels';
import { dailyFor } from '@/progression/profile';
import { RIVALS, isRivalUnlocked } from '@/duel/rules';
import { useDuel } from '@/store/duel';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { useStory } from '@/store/story';
import { getMonster } from '@/story/chapters';
import { currentLevel, isStoryComplete, totalStars } from '@/story/rules';
import { colors, fonts, palette, radius, shadows, spacing, tabBarSpace, type Hue } from '@/theme/tokens';

function randomGameId(): GameId {
  return GAMES[Math.floor(Math.random() * GAMES.length)].id;
}

/** What Mo says when you tap him. Light, silly, and never about scores. */
const MO_LINES: { text: string; mood: MascotMood }[] = [
  { text: 'Boop! Hehe, that tickles.', mood: 'excited' },
  { text: "I'm thinking about… thinking. Very deep.", mood: 'curious' },
  { text: 'Fun fact: most of an octopus’s neurons are in its arms!', mood: 'curious' },
  { text: 'Wheee! Again! Again!', mood: 'excited' },
  { text: 'Mistakes are just practice wearing a disguise.', mood: 'encouraging' },
  { text: 'Fun fact: honeybees can learn the idea of zero!', mood: 'curious' },
  { text: 'My favourite snack? Brain-teasers. Extra crunchy.', mood: 'happy' },
  { text: 'Psst… the daily challenge looks fun today.', mood: 'encouraging' },
];

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning!';
  if (hour < 18) return 'Good afternoon!';
  return 'Good evening!';
}

/** How long Mo's reply stays up before the card goes back to the next game. */
const MO_LINE_MS = 4000;

/**
 * Home fits on one screen without scrolling. Sizes step down with the phone's usable height (notches excluded):
 * roomy (most modern phones), short (iPhone SE), small (older Androids), and tiny (320×568), which
 * leaves out the workout steps.
 */
function homeSizes(height: number) {
  const roomy = { mo: 108, monster: 68, gap: spacing.md, pad: spacing.md, bigButton: true, names: true, steps: true };
  if (height >= 730) return roomy;
  const short = { ...roomy, mo: 80, monster: 50, gap: 10, pad: spacing.sm, bigButton: false };
  if (height >= 640) return short;
  const small = { ...short, mo: 72, monster: 44, gap: spacing.xs, pad: 10, names: false };
  return height >= 590 ? small : { ...small, steps: false };
}

export default function Home() {
  const [moLine, setMoLine] = useState<number | null>(null);
  const [showMoLine, setShowMoLine] = useState(false);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const size = homeSizes(height - insets.top - insets.bottom);
  const narrow = width < 360;
  const profile = useProgress();
  const showStreaks = useSettings((s) => s.showStreaks);
  const defaultDifficulty = useSettings((s) => s.defaultDifficulty);
  const storyMap = useStory((s) => s.stars);
  const nextLevel = currentLevel(storyMap);
  const storyComplete = isStoryComplete(storyMap);
  const storyStars = totalStars(storyMap);
  const duelWinsMap = useDuel((s) => s.wins);
  const openRivals = RIVALS.filter((r) => isRivalUnlocked(r.id, duelWinsMap));
  const duelRival = openRivals[openRivals.length - 1];
  const duelWins = Object.values(duelWinsMap).reduce((a, b) => a + b, 0);

  const now = new Date();
  const today = dateKey(now);
  const level = levelFromXp(profile.xp);
  const workout = dailyWorkout(today);
  const daily = dailyFor(profile, today);
  const challenge = dailyChallenge(today);
  const challengeGame = getGame(challenge.gameId)!;
  const streak = activeStreak(profile.streak, today);
  const nextWorkoutId = workout.find((id) => !daily.workoutDone.includes(id));
  const nextGame = nextWorkoutId ? getGame(nextWorkoutId)! : null;
  const workoutDoneCount = workout.filter((id) => daily.workoutDone.includes(id)).length;

  const boopMo = () => {
    playSound('tap');
    haptic('tap');
    setMoLine((i) => (i === null ? 0 : (i + 1) % MO_LINES.length));
    setShowMoLine(true);
  };
  useEffect(() => {
    if (!showMoLine) return;
    const id = setTimeout(() => setShowMoLine(false), MO_LINE_MS);
    return () => clearTimeout(id);
  }, [showMoLine, moLine]);
  const mo = showMoLine && moLine !== null ? MO_LINES[moLine] : null;

  return (
    <Screen bottomInset={tabBarSpace - 20} lively contentStyle={{ gap: size.gap }}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
            Thinkle
          </AppText>
          <AppText variant="heading" numberOfLines={1} style={{ fontFamily: fonts.black }}>
            {narrow ? 'Hello!' : greeting(now.getHours())}
          </AppText>
        </View>
        {showStreaks && streak > 0 ? (
          <View
            style={[styles.chip, { backgroundColor: palette.peach.soft }]}
            accessible
            accessibilityLabel={`${streak} day streak`}>
            <Flame size={18} color={palette.peach.deep} strokeWidth={2.6} />
            <AppText variant="label" color={palette.peach.deep} style={{ fontFamily: fonts.black }}>
              {streak}
            </AppText>
          </View>
        ) : null}
        <Bouncy
          scaleTo={0.92}
          accessibilityRole="button"
          accessibilityLabel={`Level ${level.level}, ${level.title}. ${level.xpToNext} XP to level ${level.level + 1}.`}
          accessibilityHint="Opens your level rewards"
          onPress={() => router.push('/rewards')}
          style={[styles.chip, styles.levelChip]}>
          <Star size={18} color={palette.lavender.deep} fill={palette.lavender.base} />
          <View style={{ gap: 3 }}>
            <AppText variant="label" color={palette.lavender.deep} style={{ fontFamily: fonts.black, lineHeight: 16 }}>
              {`Level ${level.level}`}
            </AppText>
            <View style={styles.levelTrack}>
              <View style={[styles.levelFill, { width: `${Math.round(level.progress * 100)}%` }]} />
            </View>
          </View>
        </Bouncy>
      </View>

      {/* The one main thing to do: today's workout, with the next game ready to go */}
      <PopIn>
        <View
          style={[
            styles.hero,
            shadows.card,
            { padding: size.pad, gap: size.pad === spacing.md ? spacing.sm : spacing.xs },
          ]}>
          <View style={styles.heroDecor} pointerEvents="none">
            <View style={[styles.bubble, { width: 190, height: 190, right: -50, top: -60 }]} />
            <View style={[styles.bubble, { width: 110, height: 110, left: -40, bottom: -40 }]} />
          </View>
          <View style={[styles.heroTop, { minHeight: size.mo }]}>
            {mo ? (
              <SpeechBubble text={mo.text} />
            ) : (
              <View style={{ flex: 1 }}>
                <AppText variant="label" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
                  {nextGame ? `Today's workout · ${workoutDoneCount + 1} of ${workout.length}` : "Today's workout"}
                </AppText>
                <AppText variant={size.names ? 'title' : 'heading'} color="#FFFFFF" numberOfLines={2}>
                  {nextGame ? nextGame.name : 'All done!'}
                </AppText>
                <AppText variant="label" color="#FFFFFF" numberOfLines={2}>
                  {nextGame ? nextGame.tagline : 'Great work. Play anything you like!'}
                </AppText>
              </View>
            )}
            <Mascot
              mood={mo?.mood ?? (nextGame && profile.totalGames > 0 ? 'happy' : 'excited')}
              size={size.mo}
              onPress={boopMo}
            />
          </View>
          <Button
            label={nextGame ? (workoutDoneCount > 0 ? 'Keep going' : 'Play now') : 'Surprise me'}
            icon={nextGame ? Play : Shuffle}
            variant="sunny"
            size={size.bigButton ? 'lg' : 'md'}
            onPress={() => openGame(nextWorkoutId ?? randomGameId())}
            accessibilityHint={nextGame ? `Opens ${nextGame.name}` : 'Opens a random game'}
          />
          {size.steps ? (
            <View style={styles.steps}>
              {workout.map((id) => (
                <WorkoutStep
                  key={id}
                  id={id}
                  state={daily.workoutDone.includes(id) ? 'done' : id === nextWorkoutId ? 'next' : 'later'}
                  showName={size.names}
                />
              ))}
              <View
                style={styles.reward}
                accessible
                accessibilityLabel={
                  daily.workoutBonusClaimed
                    ? `Workout bonus earned: ${WORKOUT_BONUS_XP} XP`
                    : `Finish all ${workout.length} for ${WORKOUT_BONUS_XP} bonus XP`
                }>
                <View style={size.names && styles.rewardArt}>
                  {daily.workoutBonusClaimed ? (
                    <Check size={size.names ? 26 : 20} color="#FFFFFF" strokeWidth={3.2} />
                  ) : (
                    <Gift size={size.names ? 26 : 20} color="#FFFFFF" strokeWidth={2.4} />
                  )}
                </View>
                <AppText variant="caption" color="#FFFFFF" style={styles.stepName}>
                  {`+${WORKOUT_BONUS_XP} XP`}
                </AppText>
              </View>
            </View>
          ) : null}
        </View>
      </PopIn>

      {/* Play modes */}
      <PopIn delay={80} style={styles.modes}>
        <ModeTile
          hue="sky"
          name="Story"
          title={storyComplete ? 'Kingdom saved! Go for 3 stars' : nextLevel.title}
          stat={`${storyStars.earned}/${storyStars.max}`}
          statIcon={Star}
          pad={size.pad}
          label={`Story mode. ${storyComplete ? 'Story complete' : `Next up: ${nextLevel.title}`}. ${storyStars.earned} of ${storyStars.max} stars.`}
          onPress={() => router.navigate('/story')}>
          <Monster
            monster={getMonster(nextLevel.monsterId)}
            mood={storyComplete ? 'freed' : 'muddled'}
            size={size.monster}
            animated={false}
          />
        </ModeTile>
        <ModeTile
          hue="coral"
          name="Duel"
          title={`${duelRival.name}, the ${duelRival.title}`}
          stat={`${duelWins} ${duelWins === 1 ? 'win' : 'wins'}`}
          statIcon={Trophy}
          pad={size.pad}
          label={`Duel a rival bot. Next rival: ${duelRival.name}, ${duelRival.title}. ${duelWins} duel wins.`}
          onPress={() => router.push('/rivals')}>
          <View>
            <Monster monster={getMonster(duelRival.monsterId)} mood="freed" size={size.monster} animated={false} />
            <View style={styles.swords}>
              <Swords size={13} color="#FFFFFF" strokeWidth={3} />
            </View>
          </View>
        </ModeTile>
      </PopIn>

      {/* Daily challenge */}
      <PopIn delay={160}>
        <Bouncy
          scaleTo={0.97}
          disabled={daily.challengeDone}
          accessibilityRole="button"
          accessibilityLabel={
            daily.challengeDone
              ? `Daily challenge complete. ${challengeGame.name}. ${CHALLENGE_BONUS_XP} XP earned.`
              : `Daily challenge: ${challengeGame.name}. ${challenge.description}. Plus ${CHALLENGE_BONUS_XP} XP.`
          }
          onPress={() => openGame(challenge.gameId, { mode: challenge.mode, difficulty: defaultDifficulty })}
          style={[styles.challenge, shadows.soft, { padding: size.names ? spacing.sm : spacing.xs }]}>
          <GameArt id={challenge.gameId} size={size.bigButton ? 46 : 38} />
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
              Daily challenge
            </AppText>
            <AppText variant="label" numberOfLines={2} style={{ fontFamily: fonts.heavy, lineHeight: 18 }}>
              {challenge.description}
            </AppText>
          </View>
          {daily.challengeDone ? (
            <View style={[styles.chip, { backgroundColor: colors.successSoft }]}>
              <Check size={16} color={colors.success} strokeWidth={3} />
              <AppText variant="caption" color={palette.mint.deep} style={{ fontFamily: fonts.heavy }}>
                Done
              </AppText>
            </View>
          ) : (
            <View style={[styles.chip, { backgroundColor: palette.sunshine.deep }]}>
              <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
                {`+${CHALLENGE_BONUS_XP} XP`}
              </AppText>
            </View>
          )}
        </Bouncy>
      </PopIn>
    </Screen>
  );
}

/** One of the three games in today's workout. Each can also be opened directly. */
function WorkoutStep({ id, state, showName }: { id: GameId; state: 'done' | 'next' | 'later'; showName: boolean }) {
  const game = getGame(id)!;
  return (
    <Bouncy
      scaleTo={0.92}
      style={styles.step}
      accessibilityRole="button"
      accessibilityLabel={`${game.name}, ${state === 'done' ? 'done' : state === 'next' ? 'up next' : 'not played yet'}`}
      accessibilityHint="Opens the game"
      onPress={() => openGame(id)}>
      <View style={[styles.stepArt, state === 'next' && { borderColor: palette.sunshine.base }]}>
        <GameArt id={id} size={34} />
        {state === 'done' ? (
          <View style={styles.doneTick}>
            <Check size={12} color="#FFFFFF" strokeWidth={3.5} />
          </View>
        ) : null}
      </View>
      {showName ? (
        <AppText variant="caption" center color="#FFFFFF" numberOfLines={2} style={styles.stepName}>
          {game.name}
        </AppText>
      ) : null}
    </Bouncy>
  );
}

/** Mo's speech bubble. It gives a tiny springy pop whenever the words change. */
function SpeechBubble({ text }: { text: string }) {
  const reduceMotion = useReduceMotion();
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    pop.value = withSequence(withTiming(0.9, { duration: 70 }), withSpring(1, { damping: 6, stiffness: 280 }));
  }, [text, reduceMotion, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View style={[styles.speech, style]} accessibilityLiveRegion="polite">
      <AppText variant="label">{text}</AppText>
    </Animated.View>
  );
}

/** An entry card for a play mode (Story, Duel), two per row. */
function ModeTile({
  hue,
  name,
  title,
  stat,
  statIcon: StatIcon,
  pad,
  label,
  onPress,
  children,
}: {
  hue: Hue;
  name: string;
  title: string;
  stat: string;
  statIcon: LucideIcon;
  pad: number;
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const h = palette[hue];
  return (
    <Bouncy
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.tile, shadows.soft, { backgroundColor: h.soft, borderColor: h.base, padding: Math.min(pad, 12) }]}>
      <View style={styles.tileTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading" color={h.deep} style={{ fontFamily: fonts.black }}>
            {name}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <StatIcon size={14} color={palette.sunshine.deep} fill={palette.sunshine.base} />
            <AppText variant="caption" numberOfLines={1} style={{ fontFamily: fonts.heavy }}>
              {stat}
            </AppText>
          </View>
        </View>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {children}
        </View>
      </View>
      <AppText variant="label" numberOfLines={2} style={{ fontFamily: fonts.heavy, lineHeight: 18 }}>
        {title}
      </AppText>
    </Bouncy>
  );
}

/** Size of each icon box in the workout row. */
const STEP_ART = 48;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  levelChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: palette.lavender.base,
  },
  levelTrack: { width: 54, height: 6, borderRadius: 3, backgroundColor: palette.lavender.soft, overflow: 'hidden' },
  levelFill: { height: '100%', borderRadius: 3, backgroundColor: colors.primary },
  hero: { backgroundColor: palette.lavender.deep, borderRadius: radius.xl },
  heroDecor: { ...StyleSheet.absoluteFill, borderRadius: radius.xl, overflow: 'hidden' },
  bubble: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  speech: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderBottomRightRadius: 4,
    padding: spacing.sm,
  },
  steps: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxs },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  stepArt: {
    width: STEP_ART,
    height: STEP_ART,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  stepName: { fontFamily: fonts.heavy, lineHeight: 16 },
  reward: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: STEP_ART },
  // Same box as a game's icon, so the gift and its label line up with the row.
  rewardArt: {
    width: STEP_ART,
    height: STEP_ART,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  doneTick: {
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
  modes: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, gap: 6, borderWidth: 2, borderRadius: radius.lg },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swords: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.coral.deep,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  challenge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: palette.sunshine.soft,
    borderWidth: 2,
    borderColor: palette.sunshine.base,
    borderRadius: radius.lg,
  },
});
