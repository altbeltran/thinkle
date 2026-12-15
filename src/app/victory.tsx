import { Redirect, router } from 'expo-router';
import { ChevronRight, Map, PartyPopper, RotateCcw, Star } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';

import { AchievementMedal } from '@/components/AchievementBadge';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Confetti } from '@/components/ui/Confetti';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { formatClock } from '@/games/timer';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound } from '@/lib/feedback';
import { levelFromXp } from '@/progression/levels';
import { getChapter, getLevel, getMonster } from '@/story/chapters';
import { useProgress } from '@/store/progress';
import { useLastSession } from '@/store/session';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

function openLevel(id: string, autostart: boolean) {
  router.replace({ pathname: '/battle/[level]', params: autostart ? { level: id, autostart: '1' } : { level: id } });
}

function toMap() {
  router.dismissTo('/story');
}

export default function Victory() {
  const story = useLastSession((s) => s.story);
  const result = useLastSession((s) => s.result);
  const outcome = useLastSession((s) => s.outcome);
  const xp = useProgress((s) => s.xp);
  const reduceMotion = useReduceMotion();

  const won = !!story?.won;
  const big = !!story && (story.chapterCleared || story.storyComplete);
  const played = useRef(false);
  useEffect(() => {
    if (!story || played.current) return;
    played.current = true;
    const id = setTimeout(
      () => {
        playSound(won ? 'fanfare' : 'complete');
        if (won) haptic('celebrate');
      },
      won ? 350 : 150,
    );
    return () => clearTimeout(id);
  }, [story, won]);

  if (!story || !result || !outcome) return <Redirect href="/story" />;

  const level = getLevel(story.levelId)!;
  const chapter = getChapter(level.chapterId)!;
  const monster = getMonster(level.monsterId);
  const hue = palette[chapter.hue];
  const next = story.unlockedLevelId ? getLevel(story.unlockedLevelId) : null;
  const nextChapter = next ? getChapter(next.chapterId) : null;
  const playerLevel = levelFromXp(xp);
  const enter = (delay: number) => (reduceMotion ? undefined : FadeInUp.delay(delay).duration(400));
  const left = story.hp - story.damage;

  const title = story.storyComplete
    ? 'You saved the Thinkle Kingdom!'
    : story.chapterCleared
      ? `${chapter.land} is saved!`
      : won
        ? `${monster.name} is free!`
        : 'So close!';
  const body = won
    ? story.storyComplete
      ? 'Every last wisp of the Muddle is gone. Mo is so proud of you!'
      : `You cleared the Muddle in ${formatClock(level.timeMs - story.remainingMs, false)}.`
    : `You cleared ${story.damage} of ${story.hp} fog. Only ${left} more ${left === 1 ? 'hit' : 'hits'} to go — you can do it!`;

  return (
    <View style={{ flex: 1 }}>
      <Screen background={hue.soft} decorated={false}>
        <View style={styles.hero}>
          {big ? (
            <View style={[styles.ribbon, { backgroundColor: palette.sunshine.base }]}>
              <PartyPopper size={16} color={palette.sunshine.deep} />
              <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
                {story.storyComplete ? 'Story complete!' : `Land ${chapter.number} complete!`}
              </AppText>
            </View>
          ) : null}
          <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(12)}>
            <Monster monster={monster} mood={won ? 'freed' : 'muddled'} size={160} />
          </Animated.View>
          <AppText variant="title" center accessibilityLiveRegion="polite">
            {title}
          </AppText>
          <AppText center color={colors.textMuted}>
            {body}
          </AppText>
        </View>

        {won ? (
          <Animated.View entering={enter(100)}>
            <Card style={{ alignItems: 'center', gap: spacing.xs }}>
              <View
                style={styles.stars}
                accessible
                accessibilityLabel={`${story.stars} of 3 stars${story.improved && !story.firstClear ? ', a new best!' : ''}`}>
                {[1, 2, 3].map((n) => (
                  <Animated.View
                    key={n}
                    entering={
                      reduceMotion
                        ? undefined
                        : ZoomIn.delay(250 + n * 180)
                            .springify()
                            .damping(9)
                    }>
                    <Star
                      size={n === 2 ? 52 : 42}
                      color={n <= story.stars ? palette.sunshine.deep : colors.border}
                      fill={n <= story.stars ? palette.sunshine.base : 'transparent'}
                      strokeWidth={2.2}
                    />
                  </Animated.View>
                ))}
              </View>
              <AppText variant="label" color={colors.textMuted} center>
                {story.stars === 3
                  ? 'Perfect — three stars!'
                  : `Finish with more time left for ${story.stars === 1 ? 'two' : 'three'} stars.`}
              </AppText>
            </Card>
          </Animated.View>
        ) : (
          <Animated.View entering={enter(100)}>
            <Card style={{ gap: spacing.sm }}>
              <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
                {`${monster.name}'s fog`}
              </AppText>
              <ProgressBar
                value={left / story.hp}
                hue="coral"
                label={`${monster.name}'s fog: ${left} of ${story.hp} left`}
              />
              <AppText variant="caption" color={colors.textMuted}>
                Tip: answers in a row make combo hits that count double, then triple.
              </AppText>
            </Card>
          </Animated.View>
        )}

        <Animated.View entering={enter(200)}>
          <View style={[styles.quote, { borderColor: hue.base }]}>
            <AppText variant="caption" color={hue.deep} style={{ fontFamily: fonts.black }}>
              {monster.name}
            </AppText>
            <AppText style={{ fontFamily: fonts.bold }}>{won ? level.win : level.lose}</AppText>
          </View>
        </Animated.View>

        {next && story.chapterCleared && nextChapter ? (
          <Animated.View entering={enter(260)}>
            <Card hue={nextChapter.hue} tone="tint" style={{ gap: 4 }}>
              <AppText variant="caption" color={palette[nextChapter.hue].deep} style={{ fontFamily: fonts.black }}>
                {`NEW LAND OPEN · LAND ${nextChapter.number}`}
              </AppText>
              <AppText variant="heading">{nextChapter.land}</AppText>
              <AppText variant="label" color={colors.textMuted}>
                {nextChapter.blurb}
              </AppText>
            </Card>
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(300)}>
          <Card hue="lavender" tone="tint" style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="heading">+{outcome.xpEarned} XP</AppText>
              <AppText variant="label" color={palette.lavender.deep}>
                Level {playerLevel.level} · {playerLevel.title}
              </AppText>
            </View>
            <ProgressBar value={playerLevel.progress} label={`Level ${playerLevel.level} progress`} />
            {outcome.levelAfter > outcome.levelBefore ? (
              <AppText variant="label" color={palette.lavender.deep}>
                {`Level up! You reached level ${outcome.levelAfter}.`}
              </AppText>
            ) : null}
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
          {won && next ? (
            <Button
              label={story.chapterCleared ? `On to ${nextChapter?.land}` : 'Next level'}
              iconRight={ChevronRight}
              hue={nextChapter?.hue ?? chapter.hue}
              size="lg"
              onPress={() => openLevel(next.id, false)}
              fullWidth
            />
          ) : null}
          {!won ? (
            <Button
              label="Try again"
              icon={RotateCcw}
              hue={chapter.hue}
              size="lg"
              onPress={() => openLevel(level.id, true)}
              fullWidth
            />
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button label="Map" icon={Map} variant="secondary" onPress={toMap} style={{ flex: 1 }} />
            {won && story.stars < 3 ? (
              <Button
                label="Replay"
                icon={RotateCcw}
                variant="secondary"
                onPress={() => openLevel(level.id, true)}
                style={{ flex: 1 }}
                accessibilityHint="Play this level again to earn more stars"
              />
            ) : null}
          </View>
        </View>
      </Screen>
      {won ? <Confetti seed={result.finishedAt % 1000} count={big ? 40 : 26} /> : null}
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
  stars: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  quote: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
});
