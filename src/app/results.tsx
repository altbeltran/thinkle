import { Redirect } from 'expo-router';
import {
  Calendar,
  Castle,
  Check,
  Flame,
  House,
  Play,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';

import { ABILITY_LOOK } from '@/components/abilityLook';
import { AchievementMedal } from '@/components/AchievementBadge';
import { Student } from '@/components/Student';
import { Companion } from '@/components/monsters/Companion';
import { StatTile } from '@/components/StatTile';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chunky } from '@/components/ui/Chunky';
import { Confetti } from '@/components/ui/Confetti';
import { CountUp } from '@/components/ui/CountUp';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { Earned } from '@/components/world/Earned';
import { getGame } from '@/games/registry';
import { resultMessage } from '@/games/scoring';
import { formatClock } from '@/games/timer';
import { haptic, playSound, tapFeedback } from '@/lib/feedback';
import { goHome, openGame } from '@/lib/navigation';
import { useReduceMotion } from '@/hooks/useMotion';
import { rewardsBetween } from '@/progression/abilities';
import { levelFromXp, levelTitle } from '@/progression/levels';
import { useGuide } from '@/store/guide';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { useWorkoutRun } from '@/store/workouts';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { shade } from '@/theme/shade';

const MODE_LABEL = {
  timed30: '30 second round',
  timed60: '60 second round',
  rush: 'Rush',
  practice: 'Practice',
  story: 'Story',
  duel: 'Duel',
} as const;

export default function Results() {
  const { width } = useWindowDimensions();
  const result = useLastSession((s) => s.result);
  const outcome = useLastSession((s) => s.outcome);
  const xp = useProgress((s) => s.xp);
  const reduceMotion = useReduceMotion();
  const run = useWorkoutRun((s) => s.run);
  // While Mo shows a new player around, the way back to the village is the big button.
  const guiding = useGuide((s) => s.step === 'play');

  // Big moments get a fanfare and confetti — once per result.
  const bigMoment = !!outcome && (outcome.isNewBest || outcome.levelAfter > outcome.levelBefore);
  const celebrate =
    !!result &&
    !!outcome &&
    (bigMoment || outcome.unlocked.length > 0 || (result.accuracy >= 90 && result.attempts >= 5));
  const celebrated = useRef(false);
  useEffect(() => {
    if (!celebrate || celebrated.current) return;
    celebrated.current = true;
    const id = setTimeout(() => {
      if (bigMoment) playSound('fanfare');
      haptic('celebrate');
    }, 450);
    return () => clearTimeout(id);
  }, [celebrate, bigMoment]);

  if (!result || !outcome) return <Redirect href="/home" />;

  const game = getGame(result.gameId)!;
  const hue = palette[game.hue];
  const msg = resultMessage(result);
  const level = levelFromXp(xp);
  const leveledUp = outcome.levelAfter > outcome.levelBefore;
  const newRewards = rewardsBetween(outcome.levelBefore, outcome.levelAfter);
  // Part-way through one of the player's own workouts: the next game comes first.
  const step = run?.workout.steps[run.index];
  const inRun = !!run && step?.gameId === result.gameId;
  const nextStep = inRun ? run.workout.steps[run.index + 1] : undefined;
  const nextInRun = () => {
    if (!nextStep) return;
    useWorkoutRun.getState().advance();
    openGame(nextStep.gameId, { difficulty: nextStep.difficulty, workout: true, autostart: true, replace: true });
  };
  const again = () =>
    openGame(game.id, {
      mode: result.mode,
      difficulty: result.difficulty,
      autostart: true,
      replace: true,
      workout: inRun,
    });
  const share = () => {
    haptic('tap');
    // Opens the phone's own share menu; closing it without sharing is fine.
    Share.share({ message: `I scored ${result.score} in ${game.name} on Thinkle! Can you beat it?` }).catch(() => {});
  };
  const enter = (delay: number) => (reduceMotion ? undefined : FadeInUp.delay(delay).duration(400));

  return (
    <View style={{ flex: 1 }}>
      <Screen
        background={hue.soft}
        decorated={false}
        contentStyle={{ gap: spacing.md }}
        footer={
          <View style={{ gap: spacing.sm }}>
            {inRun ? (
              <Button
                label={nextStep ? `Next: ${getGame(nextStep.gameId)!.name}` : 'Done'}
                icon={nextStep ? Play : Check}
                hue="sky"
                onPress={nextStep ? nextInRun : goHome}
                accessibilityHint={
                  nextStep ? `Game ${run.index + 2} of ${run.workout.steps.length} in ${run.workout.name}` : undefined
                }
                fullWidth
              />
            ) : null}
            <View style={styles.actions}>
              {guiding ? (
                <>
                  <SquareButton icon={RotateCcw} label="Play again" onPress={again} />
                  <Button
                    label={width < 350 ? 'To the village' : 'Back to the village'}
                    icon={Castle}
                    variant="sunny"
                    accessibilityHint="Takes what you earned home"
                    onPress={goHome}
                    style={{ flex: 1 }}
                  />
                </>
              ) : (
                <>
                  <SquareButton icon={House} label="Home" onPress={goHome} />
                  <Button
                    label={width < 350 ? 'Again' : 'Play again'}
                    icon={RotateCcw}
                    hue={game.hue}
                    variant={inRun ? 'secondary' : 'primary'}
                    onPress={again}
                    style={{ flex: 1 }}
                  />
                  <SquareButton
                    icon={SlidersHorizontal}
                    label="Change difficulty"
                    onPress={() =>
                      openGame(game.id, { mode: result.mode, difficulty: result.difficulty, replace: true })
                    }
                  />
                </>
              )}
            </View>
          </View>
        }>
        <View style={styles.hero}>
          <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(12)}>
            <Student mood={msg.mood} size={140} onPress={() => tapFeedback()} />
            <Companion size={64} style={styles.companion} />
          </Animated.View>
          <AppText variant="title" center accessibilityLiveRegion="polite">
            {msg.title}
          </AppText>
          <AppText variant="label" center>
            {msg.body}
          </AppText>
        </View>

        {inRun && !nextStep ? (
          <Card hue="sky" tone="tint" style={{ gap: 2 }}>
            <AppText variant="heading">{`${run.workout.name} complete!`}</AppText>
            <AppText variant="label" color={colors.textMuted}>
              {`You played all ${run.workout.steps.length} games. Nicely done.`}
            </AppText>
          </Card>
        ) : null}

        <Animated.View entering={enter(100)}>
          <View
            style={styles.board}
            accessible
            accessibilityLabel={`${game.name}. Score ${result.score}${outcome.isNewBest ? ', new personal best!' : ''}`}>
            <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
              {`${game.name} · ${MODE_LABEL[result.mode]} · ${result.difficulty[0].toUpperCase()}${result.difficulty.slice(1)}`}
            </AppText>
            <CountUp
              value={result.score}
              durationMs={Math.min(1400, 500 + result.score * 2)}
              style={{ fontFamily: fonts.black, fontSize: 60, lineHeight: 68, color: palette.sunshine.base }}
            />
            {outcome.isNewBest ? (
              <Animated.View
                entering={reduceMotion ? undefined : ZoomIn.delay(700).springify().damping(9)}
                style={styles.ribbon}>
                <Trophy size={16} color={palette.sunshine.deep} />
                <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
                  New personal best!
                </AppText>
              </Animated.View>
            ) : outcome.previousBest > 0 ? (
              <AppText variant="caption" color="#FFFFFF">
                {`Your best: ${outcome.previousBest}`}
              </AppText>
            ) : null}
          </View>
        </Animated.View>

        <Animated.View entering={enter(200)} style={styles.tiles}>
          <StatTile compact icon={Target} hue="mint" value={`${result.accuracy}%`} label="Accuracy" />
          <StatTile compact icon={Star} hue="sky" value={`${result.correct}/${result.attempts}`} label="Correct" />
          <StatTile compact icon={Flame} hue="peach" value={String(result.bestStreak)} label="Best streak" />
          {result.mode === 'rush' ? (
            <StatTile compact icon={Timer} hue="lavender" value={formatClock(result.durationMs, false)} label="Time" />
          ) : null}
          {result.avgReactionMs !== undefined ? (
            <StatTile compact icon={Timer} hue="grape" value={`${result.avgReactionMs} ms`} label="Average reaction" />
          ) : null}
          {result.longestSequence !== undefined ? (
            <StatTile
              compact
              icon={Zap}
              hue="grape"
              value={`${result.longestSequence} ${result.gameId === 'reaction-rush' ? 'stars' : 'digits'}`}
              label={result.gameId === 'reaction-rush' ? 'Biggest pattern' : 'Longest number'}
            />
          ) : null}
        </Animated.View>

        <Animated.View entering={enter(300)}>
          <Card hue="lavender" tone="tint" style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="heading">+{outcome.xpEarned} XP</AppText>
              <AppText variant="label" color={palette.lavender.deep}>
                Level {level.level} · {level.title}
              </AppText>
            </View>
            <ProgressBar value={level.progress} label={`Level ${level.level} progress`} />
            <Earned outcome={outcome} />
            {outcome.workoutBonusXp > 0 ? (
              <Bonus icon={Calendar} text={`Daily workout complete! +${outcome.workoutBonusXp} XP`} />
            ) : null}
            {outcome.challengeBonusXp > 0 ? (
              <Bonus icon={Star} text={`Daily challenge complete! +${outcome.challengeBonusXp} XP`} />
            ) : null}
            {result.attempts === 0 ? (
              <AppText variant="caption" color={colors.textMuted}>
                Answer at least one question to earn XP.
              </AppText>
            ) : null}
          </Card>
        </Animated.View>

        {leveledUp ? (
          <Animated.View entering={enter(350)}>
            <Card hue="sunshine" tone="tint" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={styles.levelBadge}>
                <AppText variant="title" color="#FFFFFF">
                  {outcome.levelAfter}
                </AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="heading">Level up!</AppText>
                <AppText variant="label" color={colors.textMuted}>
                  {`You're now a ${levelTitle(outcome.levelAfter)}.`}
                </AppText>
              </View>
              <Sparkles size={28} color={palette.sunshine.deep} />
            </Card>
            {newRewards.length > 0 ? (
              <Card hue="grape" tone="tint" style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                <AppText variant="label" style={{ fontFamily: fonts.black }}>
                  {newRewards.length > 1 ? 'New abilities unlocked!' : 'New ability unlocked!'}
                </AppText>
                {newRewards.map((r) => {
                  const look = ABILITY_LOOK[r.ability];
                  const Icon = look.icon;
                  return (
                    <View key={r.level} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                      <View style={[styles.abilityIcon, { backgroundColor: palette[look.hue].soft }]}>
                        <Icon size={22} color={palette[look.hue].deep} strokeWidth={2.4} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
                          {r.title}
                        </AppText>
                        <AppText variant="caption" color={colors.textMuted}>
                          {r.description}
                        </AppText>
                      </View>
                    </View>
                  );
                })}
              </Card>
            ) : null}
          </Animated.View>
        ) : null}

        {outcome.unlocked.length > 0 ? (
          <Animated.View entering={enter(400)}>
            <Card style={{ gap: spacing.sm }}>
              <AppText variant="heading">New badge{outcome.unlocked.length > 1 ? 's' : ''}!</AppText>
              {outcome.unlocked.map((a) => (
                <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <AchievementMedal def={a} unlocked size={52} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
                      {a.title}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {a.description}
                    </AppText>
                  </View>
                </View>
              ))}
            </Card>
          </Animated.View>
        ) : null}

        {result.score > 0 ? (
          <Button label="Share my score" icon={Share2} variant="ghost" size="md" onPress={share} fullWidth />
        ) : null}
      </Screen>
      {celebrate ? <Confetti seed={result.finishedAt % 1000} count={bigMoment ? 36 : 22} /> : null}
    </View>
  );
}

/** A square button with just a picture, beside the main one. */
function SquareButton({ icon: Icon, label, onPress }: { icon: typeof Star; label: string; onPress: () => void }) {
  return (
    <Chunky
      color={colors.surface}
      edge={colors.border}
      outline={colors.border}
      depth={6}
      accessibilityLabel={label}
      onPress={onPress}
      faceStyle={styles.square}>
      <Icon size={24} color={colors.primaryDeep} strokeWidth={2.6} />
    </Chunky>
  );
}

function Bonus({ icon: Icon, text }: { icon: typeof Star; text: string }) {
  return (
    <View style={[styles.bonus]}>
      <Icon size={16} color={colors.success} />
      <AppText variant="label" color={colors.success}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  companion: { position: 'absolute', right: -52, bottom: 0 },
  hero: { alignItems: 'center', gap: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  square: { width: 58, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  board: {
    alignItems: 'center',
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderBottomWidth: 6,
    borderBottomColor: shade(colors.stage),
    backgroundColor: colors.stage,
  },
  ribbon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.sunshine.base,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  abilityIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  levelBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: palette.sunshine.deep,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
  },
  bonus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successSoft,
    borderRadius: radius.sm,
    padding: 8,
  },
});
