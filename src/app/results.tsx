import { Redirect } from 'expo-router';
import {
  Calendar,
  Flame,
  Gamepad2,
  House,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';

import { ABILITY_LOOK } from '@/components/abilityLook';
import { AchievementMedal } from '@/components/AchievementBadge';
import { Mascot } from '@/components/Mascot';
import { StatTile } from '@/components/StatTile';
import { AppText } from '@/components/ui/AppText';
import { Sparkle } from '@/components/ui/Backdrop';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Confetti } from '@/components/ui/Confetti';
import { CountUp } from '@/components/ui/CountUp';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { getGame } from '@/games/registry';
import { resultMessage } from '@/games/scoring';
import { formatClock } from '@/games/timer';
import { haptic, playSound } from '@/lib/feedback';
import { goHome, openGame } from '@/lib/navigation';
import { useReduceMotion } from '@/hooks/useMotion';
import { rewardsBetween } from '@/progression/abilities';
import { levelFromXp, levelTitle } from '@/progression/levels';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import Svg from 'react-native-svg';

const MODE_LABEL = {
  timed30: '30 second round',
  timed60: '60 second round',
  rush: 'Rush',
  practice: 'Practice',
  story: 'Story',
  duel: 'Duel',
} as const;

export default function Results() {
  const result = useLastSession((s) => s.result);
  const outcome = useLastSession((s) => s.outcome);
  const xp = useProgress((s) => s.xp);
  const reduceMotion = useReduceMotion();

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
  const enter = (delay: number) => (reduceMotion ? undefined : FadeInUp.delay(delay).duration(400));

  return (
    <View style={{ flex: 1 }}>
      <Screen background={hue.soft} decorated={false}>
        <View style={styles.hero}>
          <View
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            <Svg width="100%" height="100%" viewBox="0 0 300 200">
              <Sparkle x={40} y={40} size={9} color={palette.sunshine.base} />
              <Sparkle x={262} y={56} size={7} color={palette.coral.base} />
              <Sparkle x={250} y={160} size={6} color={palette.sky.base} />
              <Sparkle x={56} y={150} size={5} color={palette.lavender.base} />
            </Svg>
          </View>
          <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(12)}>
            <Mascot mood={msg.mood} size={150} />
          </Animated.View>
          <AppText variant="title" center accessibilityLiveRegion="polite">
            {msg.title}
          </AppText>
          <AppText center color={colors.textMuted}>
            {msg.body}
          </AppText>
          <AppText variant="caption" color={hue.deep} style={{ fontFamily: fonts.heavy }}>
            {`${game.name} · ${MODE_LABEL[result.mode]} · ${result.difficulty[0].toUpperCase()}${result.difficulty.slice(1)}`}
          </AppText>
        </View>

        <Animated.View entering={enter(100)}>
          <Card
            style={{ alignItems: 'center', gap: 4 }}
            accessible
            accessibilityLabel={`Score ${result.score}${outcome.isNewBest ? ', new personal best!' : ''}`}>
            {outcome.isNewBest ? (
              <View style={[styles.ribbon, { backgroundColor: palette.sunshine.base }]}>
                <Trophy size={16} color={palette.sunshine.deep} />
                <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
                  New personal best!
                </AppText>
              </View>
            ) : null}
            <AppText variant="caption" color={colors.textMuted}>
              SCORE
            </AppText>
            <CountUp
              value={result.score}
              durationMs={Math.min(1400, 500 + result.score * 2)}
              style={{ fontFamily: fonts.black, fontSize: 56, lineHeight: 64, color: hue.deep }}
            />
            {result.mode !== 'practice' && !outcome.isNewBest && outcome.previousBest > 0 ? (
              <AppText variant="caption" color={colors.textMuted}>
                Your best: {outcome.previousBest}
              </AppText>
            ) : null}
          </Card>
        </Animated.View>

        <Animated.View entering={enter(200)} style={styles.tiles}>
          <StatTile icon={Target} hue="mint" value={`${result.accuracy}%`} label="Accuracy" />
          <StatTile icon={Star} hue="sky" value={`${result.correct}/${result.attempts}`} label="Correct" />
          <StatTile icon={Flame} hue="peach" value={String(result.bestStreak)} label="Best streak" />
        </Animated.View>

        {result.mode === 'rush' || result.avgReactionMs !== undefined || result.longestSequence !== undefined ? (
          <Animated.View entering={enter(250)} style={styles.tiles}>
            {result.mode === 'rush' ? (
              <StatTile icon={Timer} hue="sky" value={formatClock(result.durationMs, false)} label="Time lasted" />
            ) : null}
            {result.avgReactionMs !== undefined ? (
              <StatTile icon={Timer} hue="grape" value={`${result.avgReactionMs} ms`} label="Average reaction" />
            ) : null}
            {result.longestSequence !== undefined ? (
              <StatTile
                icon={Zap}
                hue="grape"
                value={`${result.longestSequence} ${result.gameId === 'reaction-rush' ? 'stars' : 'digits'}`}
                label={result.gameId === 'reaction-rush' ? 'Biggest pattern' : 'Longest number'}
              />
            ) : null}
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(300)}>
          <Card hue="lavender" tone="tint" style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="heading">+{outcome.xpEarned} XP</AppText>
              <AppText variant="label" color={palette.lavender.deep}>
                Level {level.level} · {level.title}
              </AppText>
            </View>
            <ProgressBar value={level.progress} label={`Level ${level.level} progress`} />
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

        <View style={{ gap: spacing.sm }}>
          <Button
            label="Play again"
            icon={RotateCcw}
            hue={game.hue}
            onPress={() =>
              openGame(game.id, { mode: result.mode, difficulty: result.difficulty, autostart: true, replace: true })
            }
            fullWidth
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button label="Home" icon={House} variant="secondary" onPress={goHome} style={{ flex: 1 }} />
            <Button
              label="Change"
              icon={Gamepad2}
              variant="secondary"
              onPress={() => openGame(game.id, { mode: result.mode, difficulty: result.difficulty, replace: true })}
              style={{ flex: 1 }}
              accessibilityHint="Pick a different round length or difficulty"
            />
          </View>
        </View>
      </Screen>
      {celebrate ? <Confetti seed={result.finishedAt % 1000} count={bigMoment ? 36 : 22} /> : null}
    </View>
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
  hero: { alignItems: 'center', gap: 6, paddingTop: spacing.md },
  ribbon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: 4,
  },
  tiles: { flexDirection: 'row', gap: spacing.sm },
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
