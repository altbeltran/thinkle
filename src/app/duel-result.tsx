import { Redirect, router } from 'expo-router';
import { ChevronRight, House, PartyPopper, RotateCcw, Users } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';

import { AchievementMedal } from '@/components/AchievementBadge';
import { MATCH_MONSTER, Student } from '@/components/Student';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Confetti } from '@/components/ui/Confetti';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { Earned } from '@/components/world/Earned';
import { DUEL_MAX_POWER, getRival } from '@/duel/rules';
import { getGame } from '@/games/registry';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound } from '@/lib/feedback';
import { goHome } from '@/lib/navigation';
import { levelFromXp } from '@/progression/levels';
import { canMeetRival } from '@/plus/access';
import { useAccess } from '@/store/entitlements';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { getMonster } from '@/monsters/catalog';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

function openDuel(rivalId: string, game: string, autostart: boolean) {
  router.replace({
    pathname: '/duel/[rival]',
    params: autostart ? { rival: rivalId, game, autostart: '1' } : { rival: rivalId, game },
  });
}

export default function DuelResult() {
  const access = useAccess();
  const duel = useLastSession((s) => s.duel);
  const result = useLastSession((s) => s.result);
  const outcome = useLastSession((s) => s.outcome);
  const xp = useProgress((s) => s.xp);
  const reduceMotion = useReduceMotion();

  const won = duel?.result === 'win';
  const played = useRef(false);
  useEffect(() => {
    if (!duel || played.current) return;
    played.current = true;
    const id = setTimeout(() => {
      playSound(won ? 'fanfare' : 'complete');
      if (won) haptic('celebrate');
    }, 300);
    return () => clearTimeout(id);
  }, [duel, won]);

  if (!duel || !result || !outcome) return <Redirect href="/rivals" />;

  const rival = getRival(duel.rivalId)!;
  const monster = getMonster(rival.monsterId);
  const game = getGame(duel.game)!;
  const opened = duel.unlockedRivalId;
  const unlocked = opened && canMeetRival(access, opened) ? getRival(opened) : null;
  const level = levelFromXp(xp);
  const enter = (delay: number) => (reduceMotion ? undefined : FadeInUp.delay(delay).duration(400));

  const title = won
    ? duel.knockout
      ? 'Knockout win!'
      : 'You win!'
    : duel.result === 'draw'
      ? "It's a draw!"
      : `${rival.name} wins this time`;
  const body = won
    ? `You beat ${rival.name} at ${game.name}!`
    : duel.result === 'draw'
      ? 'Perfectly matched. One more?'
      : 'So close — every duel makes you quicker. Try a rematch!';
  const quote = won ? rival.onLose : duel.result === 'draw' ? rival.onDraw : rival.onWin;

  return (
    <View style={{ flex: 1 }}>
      <Screen background={palette.coral.soft} decorated={false}>
        <View style={styles.hero}>
          {duel.knockout && won ? (
            <View style={[styles.ribbon, { backgroundColor: palette.sunshine.base }]}>
              <PartyPopper size={16} color={palette.sunshine.deep} />
              <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
                Their bar is empty!
              </AppText>
            </View>
          ) : null}
          <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(12)} style={styles.faceoff}>
            <Student mood={won ? 'excited' : 'encouraging'} size={Math.round(110 * MATCH_MONSTER)} />
            <Monster monster={monster} mood={won ? 'hit' : 'freed'} size={110} friendly />
          </Animated.View>
          <AppText variant="title" center accessibilityLiveRegion="polite">
            {title}
          </AppText>
          <AppText center color={colors.textMuted}>
            {body}
          </AppText>
        </View>

        <Animated.View entering={enter(100)}>
          <Card style={{ gap: spacing.sm }}>
            <FinalBar name="You" value={duel.power} hue="lavender" detail={`${duel.playerCorrect} right`} />
            <FinalBar
              name={rival.name}
              value={DUEL_MAX_POWER - duel.power}
              hue="coral"
              detail={`${duel.rivalCorrect} of ${duel.rivalAttempts} right`}
            />
          </Card>
        </Animated.View>

        <Animated.View entering={enter(180)}>
          <View style={styles.quote}>
            <AppText variant="caption" color={palette.coral.deep} style={{ fontFamily: fonts.black }}>
              {rival.name}
            </AppText>
            <AppText style={{ fontFamily: fonts.bold }}>{quote}</AppText>
          </View>
        </Animated.View>

        {unlocked ? (
          <Animated.View entering={enter(240)}>
            <Card hue="sunshine" tone="tint" style={styles.unlock}>
              <Monster monster={getMonster(unlocked.monsterId)} mood="freed" size={64} animated={false} />
              <View style={{ flex: 1 }}>
                <AppText variant="caption" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
                  NEW RIVAL UNLOCKED
                </AppText>
                <AppText variant="heading">{unlocked.name}</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {`${unlocked.title} · faster and sharper`}
                </AppText>
              </View>
            </Card>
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
            <Earned outcome={outcome} />
            {outcome.unlocked.map((a) => (
              <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <AchievementMedal def={a} unlocked size={44} />
                <AppText variant="label" style={{ flex: 1, fontFamily: fonts.heavy }}>
                  {`New badge: ${a.title}`}
                </AppText>
              </View>
            ))}
          </Card>
        </Animated.View>

        <View style={{ gap: spacing.sm }}>
          {unlocked ? (
            <Button
              label={`Duel ${unlocked.name}`}
              iconRight={ChevronRight}
              hue="coral"
              size="lg"
              onPress={() => openDuel(unlocked.id, duel.game, false)}
              fullWidth
            />
          ) : null}
          <Button
            label="Rematch"
            icon={RotateCcw}
            hue="coral"
            variant={unlocked ? 'secondary' : 'primary'}
            size={unlocked ? 'md' : 'lg'}
            onPress={() => openDuel(rival.id, duel.game, true)}
            fullWidth
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button
              label="Rivals"
              icon={Users}
              variant="secondary"
              onPress={() => router.dismissTo('/rivals')}
              style={{ flex: 1 }}
            />
            <Button label="Home" icon={House} variant="secondary" onPress={goHome} style={{ flex: 1 }} />
          </View>
        </View>
      </Screen>
      {won ? <Confetti seed={result.finishedAt % 1000} count={duel.knockout ? 40 : 28} /> : null}
    </View>
  );
}

function FinalBar({
  name,
  value,
  hue,
  detail,
}: {
  name: string;
  value: number;
  hue: 'lavender' | 'coral';
  detail: string;
}) {
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.rowBetween}>
        <AppText variant="label" style={{ fontFamily: fonts.black }}>
          {name}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {`${detail} · power ${value}/${DUEL_MAX_POWER}`}
        </AppText>
      </View>
      <ProgressBar value={value / DUEL_MAX_POWER} hue={hue} label={`${name} power: ${value} of ${DUEL_MAX_POWER}`} />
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
  },
  faceoff: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  quote: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: palette.coral.base,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  unlock: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
});
