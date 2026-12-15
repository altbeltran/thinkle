import { router } from 'expo-router';
import { Check, ChevronRight, Flame, Gift, Play, Star, Swords, Trophy, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { GameArt } from '@/components/game/GameArt';
import { Mascot, type MascotMood } from '@/components/Mascot';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Bouncy } from '@/components/ui/Bouncy';
import { Card } from '@/components/ui/Card';
import { PopIn } from '@/components/ui/PopIn';
import { ProgressBar } from '@/components/ui/ProgressBar';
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
import { getChapter, getMonster } from '@/story/chapters';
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
  if (hour < 12) return 'Good morning, thinker!';
  if (hour < 18) return 'Good afternoon, thinker!';
  return 'Good evening, thinker!';
}

export default function Home() {
  const [moLine, setMoLine] = useState<number | null>(null);
  const profile = useProgress();
  const showStreaks = useSettings((s) => s.showStreaks);
  const defaultDifficulty = useSettings((s) => s.defaultDifficulty);
  const storyMap = useStory((s) => s.stars);
  const nextLevel = currentLevel(storyMap);
  const storyChapter = getChapter(nextLevel.chapterId)!;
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
  const nextWorkoutGame = workout.find((id) => !daily.workoutDone.includes(id));
  const workoutDoneCount = workout.filter((id) => daily.workoutDone.includes(id)).length;

  const playNow = () => {
    openGame(nextWorkoutGame ?? randomGameId());
  };

  const bubble =
    profile.totalGames === 0
      ? "Ready for your very first brain game? Let's go!"
      : daily.workoutBonusClaimed
        ? 'Workout done! Anything else is a bonus.'
        : `Your daily workout is ${workoutDoneCount}/3 done. You've got this!`;

  const boopMo = () => {
    playSound('tap');
    haptic('tap');
    setMoLine((i) => (i === null ? 0 : (i + 1) % MO_LINES.length));
  };
  const mo = moLine === null ? null : MO_LINES[moLine];

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
            Thinkle
          </AppText>
          <AppText variant="heading" numberOfLines={1} adjustsFontSizeToFit>
            {greeting(now.getHours())}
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
      </View>

      {/* Mascot greeting + level */}
      <PopIn>
        <Card hue="lavender" tone="tint" style={{ gap: spacing.sm, padding: spacing.md }}>
          <View style={styles.hero}>
            <Mascot mood={mo?.mood ?? (profile.totalGames === 0 ? 'excited' : 'happy')} size={88} onPress={boopMo} />
            <View style={{ flex: 1, gap: spacing.sm }}>
              <SpeechBubble text={mo?.text ?? bubble} />
              <Button
                label="Play now"
                icon={Play}
                onPress={playNow}
                size="md"
                accessibilityHint="Starts your next workout game"
              />
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Level ${level.level}, ${level.title}. ${profile.xp} XP, ${level.xpToNext} to level ${level.level + 1}.`}
            accessibilityHint="Opens your progress"
            onPress={() => router.navigate('/progress')}
            style={styles.levelRow}>
            <View style={styles.levelBadge}>
              <AppText variant="label" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
                {level.level}
              </AppText>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.rowBetween}>
                <AppText variant="label" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.heavy }}>
                  {level.title}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {`${level.xpToNext} XP to level ${level.level + 1}`}
                </AppText>
              </View>
              <ProgressBar value={level.progress} hue="lavender" height={10} label={`Level ${level.level} progress`} />
            </View>
          </Pressable>
        </Card>
      </PopIn>

      {/* Play modes */}
      <PopIn delay={80} style={styles.modes}>
        <ModeTile
          hue={storyChapter.hue}
          kicker="STORY"
          title={storyComplete ? 'Kingdom saved!' : nextLevel.title}
          detail={storyComplete ? 'Go for 3 stars' : `Land ${storyChapter.number} · ${storyChapter.land}`}
          footer={`${storyStars.earned}/${storyStars.max}`}
          footerIcon={Star}
          label={`Story mode. ${storyComplete ? 'Story complete' : `Next up: ${nextLevel.title}`}. ${storyStars.earned} of ${storyStars.max} stars.`}
          onPress={() => router.navigate('/story')}>
          <Monster
            monster={getMonster(nextLevel.monsterId)}
            mood={storyComplete ? 'freed' : 'muddled'}
            size={60}
            animated={false}
          />
        </ModeTile>
        <ModeTile
          hue="coral"
          kicker="DUEL · VS BOT"
          title={`vs ${duelRival.name}`}
          detail={duelRival.title}
          footer={`${duelWins} ${duelWins === 1 ? 'win' : 'wins'}`}
          footerIcon={Trophy}
          label={`Duel a rival bot. Next rival: ${duelRival.name}, ${duelRival.title}. ${duelWins} duel wins.`}
          onPress={() => router.push('/rivals')}>
          <View style={styles.versus}>
            <Mascot mood="excited" size={46} animated={false} />
            <Swords size={14} color={palette.coral.deep} />
            <Monster monster={getMonster(duelRival.monsterId)} mood="freed" size={46} animated={false} />
          </View>
        </ModeTile>
      </PopIn>

      {/* Today: workout + challenge in one card */}
      <PopIn delay={160}>
        <Card hue="mint" tone="tint" style={{ gap: spacing.sm, padding: spacing.md }}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
                Today
              </AppText>
              <AppText variant="caption" color={palette.mint.deep} style={{ fontFamily: fonts.heavy }}>
                {daily.workoutBonusClaimed ? 'Workout done!' : `Workout ${workoutDoneCount}/3`}
              </AppText>
            </View>
            <View style={[styles.chip, { backgroundColor: colors.surface, paddingVertical: 3 }]}>
              <Gift size={14} color={palette.mint.deep} />
              <AppText variant="caption" color={palette.mint.deep} style={{ fontFamily: fonts.heavy }}>
                +{WORKOUT_BONUS_XP} XP
              </AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {workout.map((id) => {
              const g = getGame(id)!;
              const done = daily.workoutDone.includes(id);
              const next = id === nextWorkoutGame;
              return (
                <Bouncy
                  key={id}
                  scaleTo={0.92}
                  style={[styles.workoutItem, next && { borderColor: palette.mint.base }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.name}, ${done ? 'done' : next ? 'up next' : 'not played yet'}`}
                  accessibilityHint="Opens the game"
                  onPress={() => openGame(id)}>
                  <View>
                    <GameArt id={id} size={40} />
                    {done ? (
                      <View style={styles.doneTick}>
                        <Check size={12} color="#FFFFFF" strokeWidth={3.5} />
                      </View>
                    ) : null}
                  </View>
                  <AppText
                    variant="caption"
                    center
                    numberOfLines={1}
                    style={{ fontFamily: fonts.bold, fontSize: 12, lineHeight: 15 }}>
                    {g.name}
                  </AppText>
                </Bouncy>
              );
            })}
          </View>
          {/* Daily challenge, as one tappable row */}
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
            style={styles.challenge}>
            <GameArt id={challenge.gameId} size={40} />
            <View style={{ flex: 1 }}>
              <AppText
                variant="caption"
                color={palette.sunshine.deep}
                style={{ fontFamily: fonts.black, fontSize: 11 }}>
                DAILY CHALLENGE
              </AppText>
              <AppText variant="label" numberOfLines={2} style={{ fontFamily: fonts.heavy, lineHeight: 18 }}>
                {challenge.description}
              </AppText>
            </View>
            {daily.challengeDone ? (
              <View style={[styles.chip, { backgroundColor: colors.successSoft }]}>
                <Check size={14} color={colors.success} strokeWidth={3} />
                <AppText variant="caption" color={colors.success} style={{ fontFamily: fonts.heavy }}>
                  Done
                </AppText>
              </View>
            ) : (
              <View style={[styles.chip, { backgroundColor: palette.sunshine.deep }]}>
                <Star size={14} color="#FFFFFF" fill="#FFFFFF" />
                <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
                  +{CHALLENGE_BONUS_XP}
                </AppText>
              </View>
            )}
          </Bouncy>
        </Card>
      </PopIn>
    </Screen>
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

/** A square-ish entry tile for a play mode (Story, Duel), two per row. */
function ModeTile({
  hue,
  kicker,
  title,
  detail,
  footer,
  footerIcon: FooterIcon,
  label,
  onPress,
  children,
}: {
  hue: Hue;
  kicker: string;
  title: string;
  detail: string;
  footer: string;
  footerIcon: LucideIcon;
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
      style={[styles.tile, shadows.soft, { backgroundColor: h.soft, borderColor: h.base }]}>
      <View style={styles.tileArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {children}
      </View>
      <AppText variant="caption" color={h.deep} numberOfLines={1} style={{ fontFamily: fonts.black, fontSize: 11 }}>
        {kicker}
      </AppText>
      <AppText
        variant="label"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontFamily: fonts.black, fontSize: 15, lineHeight: 19 }}>
        {title}
      </AppText>
      <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
        {detail}
      </AppText>
      <View style={styles.tileFoot}>
        <View style={styles.tileStat}>
          <FooterIcon size={14} color={palette.sunshine.deep} fill={palette.sunshine.base} />
          <AppText variant="caption" style={{ fontFamily: fonts.heavy }}>
            {footer}
          </AppText>
        </View>
        <View style={[styles.tileGo, { backgroundColor: h.deep }]}>
          <ChevronRight size={16} color="#FFFFFF" strokeWidth={3} />
        </View>
      </View>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  modes: { flexDirection: 'row', gap: spacing.sm },
  section: { gap: spacing.lg },
  tile: {
    flex: 1,
    borderWidth: 2,
    borderRadius: radius.lg,
    padding: spacing.sm,
    gap: 2,
  },
  tileArt: { height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  tileFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: 6,
  },
  tileStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  tileGo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  versus: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  speech: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderBottomLeftRadius: 4,
    padding: spacing.sm,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  levelBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
  },
  workoutItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  challenge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: palette.sunshine.soft,
    borderRadius: radius.md,
    padding: spacing.xs,
    paddingRight: spacing.sm,
  },
  doneTick: {
    position: 'absolute',
    right: -4,
    top: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', justifyContent: 'space-between' },
});
