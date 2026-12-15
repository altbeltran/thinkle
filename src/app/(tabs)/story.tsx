import { router } from 'expo-router';
import { ChevronDown, ChevronUp, Crown, Lock, Play, Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic } from '@/lib/feedback';
import { CHAPTERS, getMonster, type Chapter, type StoryLevel } from '@/story/chapters';
import {
  chapterStars,
  currentLevel,
  isChapterUnlocked,
  isStoryComplete,
  isUnlocked,
  totalStars,
  type StarMap,
} from '@/story/rules';
import { useStory } from '@/store/story';
import { colors, fonts, palette, radius, spacing, tabBarSpace } from '@/theme/tokens';

function openLevel(id: string) {
  router.push({ pathname: '/battle/[level]', params: { level: id } });
}

export default function StoryMap() {
  const stars = useStory((s) => s.stars);
  const current = currentLevel(stars);
  const complete = isStoryComplete(stars);
  const total = totalStars(stars);
  const currentChapter = CHAPTERS.find((c) => c.id === current.chapterId)!;
  const monster = getMonster(current.monsterId);
  const started = Object.keys(stars).length > 0;
  // Only one land is open at a time — the one you're on — so the map stays short.
  const [openLand, setOpenLand] = useState<string | null>(complete ? null : currentChapter.id);

  return (
    <Screen bottomInset={tabBarSpace} lively>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
            Story mode
          </AppText>
          <AppText variant="title">Clear the Muddle</AppText>
        </View>
        <View
          style={[styles.chip, { backgroundColor: palette.sunshine.soft }]}
          accessible
          accessibilityLabel={`${total.earned} of ${total.max} stars collected`}>
          <Star size={18} color={palette.sunshine.deep} fill={palette.sunshine.base} />
          <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
            {`${total.earned}/${total.max}`}
          </AppText>
        </View>
      </View>

      {started ? null : (
        <AppText color={colors.textMuted}>
          A gray fog called the Muddle has made the creatures of the Thinkle Kingdom grumpy. Help Mo clear it, one land
          at a time!
        </AppText>
      )}

      {/* Continue */}
      <Card hue={currentChapter.hue} tone="tint" style={styles.continue}>
        <Monster monster={monster} mood={complete ? 'freed' : 'muddled'} size={84} />
        <View style={{ flex: 1, gap: 6 }}>
          <AppText variant="caption" color={palette[currentChapter.hue].deep} style={{ fontFamily: fonts.black }}>
            {complete ? 'STORY COMPLETE' : `NEXT UP · ${currentChapter.land.toUpperCase()}`}
          </AppText>
          <AppText variant="subheading" style={{ fontFamily: fonts.heavy }}>
            {complete ? 'The kingdom is saved! Replay any level for 3 stars.' : current.title}
          </AppText>
          <Button
            label={complete ? 'Rematch' : Object.keys(stars).length === 0 ? 'Start the story' : 'Continue'}
            icon={Play}
            hue={currentChapter.hue}
            size="md"
            onPress={() => openLevel(current.id)}
          />
        </View>
      </Card>

      {CHAPTERS.map((chapter, i) => (
        <ChapterCard
          key={chapter.id}
          chapter={chapter}
          stars={stars}
          currentId={complete ? null : current.id}
          previous={i > 0 ? CHAPTERS[i - 1] : null}
          expanded={openLand === chapter.id}
          onToggle={() => {
            haptic('tap');
            setOpenLand((id) => (id === chapter.id ? null : chapter.id));
          }}
        />
      ))}
    </Screen>
  );
}

function ChapterCard({
  chapter,
  stars,
  currentId,
  previous,
  expanded,
  onToggle,
}: {
  chapter: Chapter;
  stars: StarMap;
  currentId: string | null;
  previous: Chapter | null;
  expanded: boolean;
  onToggle: () => void;
}) {
  const open = isChapterUnlocked(chapter, stars);
  const hue = palette[chapter.hue];
  const cs = chapterStars(chapter, stars);
  const boss = chapter.levels[chapter.levels.length - 1];
  const prevBoss = previous ? getMonster(previous.levels[previous.levels.length - 1].monsterId) : null;

  if (!expanded || !open) {
    // A one-line summary: tap to open its level path. Locked lands just say how to open them.
    return (
      <Bouncy
        scaleTo={0.97}
        disabled={!open}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={
          open
            ? `Land ${chapter.number}, ${chapter.land}. ${cs.earned} of ${cs.max} stars. Show levels.`
            : `Land ${chapter.number}, ${chapter.land}, locked. Free ${prevBoss?.name ?? 'the boss'} to open it.`
        }
        style={[
          styles.landRow,
          open ? { backgroundColor: hue.soft, borderColor: hue.base + '55' } : styles.landLocked,
        ]}>
        <View style={[styles.landBadge, { backgroundColor: open ? hue.deep : colors.surfaceMuted }]}>
          {open ? (
            <AppText variant="label" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
              {chapter.number}
            </AppText>
          ) : (
            <Lock size={16} color={colors.textMuted} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" numberOfLines={1} style={{ fontFamily: fonts.heavy }}>
            {chapter.land}
          </AppText>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {open
              ? cs.earned === cs.max
                ? 'All stars collected!'
                : `Boss: ${getMonster(boss.monsterId).name}`
              : `Free ${prevBoss?.name ?? 'the boss'} to open`}
          </AppText>
        </View>
        {open ? (
          <>
            <View style={styles.miniStars}>
              <Star size={14} color={palette.sunshine.deep} fill={palette.sunshine.base} />
              <AppText variant="caption" style={{ fontFamily: fonts.black }}>
                {`${cs.earned}/${cs.max}`}
              </AppText>
            </View>
            <ChevronDown size={20} color={hue.deep} strokeWidth={2.6} />
          </>
        ) : null}
      </Bouncy>
    );
  }

  return (
    <Card
      hue={open ? chapter.hue : undefined}
      tone={open ? 'tint' : 'plain'}
      style={[{ gap: spacing.md }, !open && { opacity: 0.75 }]}>
      <Bouncy
        scaleTo={0.98}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={`Land ${chapter.number}, ${chapter.land}. ${cs.earned} of ${cs.max} stars. Hide levels.`}
        style={styles.chapterHead}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={open ? hue.deep : colors.textMuted} style={{ fontFamily: fonts.black }}>
            {`LAND ${chapter.number}`}
          </AppText>
          <AppText variant="heading">{chapter.land}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {open ? chapter.blurb : `Free ${prevBoss?.name ?? 'the boss'} to open this land.`}
          </AppText>
        </View>
        {open ? (
          <View style={styles.miniStars} accessible accessibilityLabel={`${cs.earned} of ${cs.max} stars`}>
            <Star size={16} color={palette.sunshine.deep} fill={palette.sunshine.base} />
            <AppText variant="label" style={{ fontFamily: fonts.black }}>
              {`${cs.earned}/${cs.max}`}
            </AppText>
          </View>
        ) : (
          <Lock size={22} color={colors.textMuted} accessibilityLabel="Locked" />
        )}
        <ChevronUp size={20} color={hue.deep} strokeWidth={2.6} />
      </Bouncy>

      <View style={styles.path}>
        <View style={[styles.pathLine, { backgroundColor: open ? hue.base : colors.border }]} />
        {chapter.levels.map((level) => (
          <LevelNode
            key={level.id}
            level={level}
            chapter={chapter}
            stars={stars[level.id] ?? 0}
            unlocked={isUnlocked(level.id, stars)}
            current={level.id === currentId}
          />
        ))}
      </View>

      {open ? (
        <AppText variant="caption" color={colors.textMuted}>
          {`Boss: ${getMonster(boss.monsterId).name}${(stars[boss.id] ?? 0) > 0 ? ' — freed!' : ''}`}
        </AppText>
      ) : null}
    </Card>
  );
}

function LevelNode({
  level,
  chapter,
  stars,
  unlocked,
  current,
}: {
  level: StoryLevel;
  chapter: Chapter;
  stars: number;
  unlocked: boolean;
  current: boolean;
}) {
  const hue = palette[chapter.hue];
  const cleared = stars > 0;
  const size = level.boss ? 58 : 48;
  const label = unlocked
    ? `Level ${level.number}, ${level.title}${level.boss ? ', boss battle' : ''}, ${
        cleared ? `${stars} of 3 stars` : current ? 'next to play' : 'not beaten yet'
      }`
    : `Level ${level.number}, locked`;

  return (
    <View style={styles.nodeWrap}>
      {current ? <PulseRing size={size} color={hue.base} /> : null}
      <Bouncy
        scaleTo={0.88}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !unlocked }}
        disabled={!unlocked}
        onPress={() => {
          haptic('tap');
          openLevel(level.id);
        }}
        hitSlop={4}
        style={[
          styles.node,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: !unlocked ? colors.surfaceMuted : cleared ? hue.deep : colors.surface,
            borderColor: !unlocked ? colors.border : hue.deep,
            borderWidth: current ? 4 : 2.5,
          },
        ]}>
        {!unlocked ? (
          <Lock size={18} color={colors.textMuted} />
        ) : level.boss ? (
          <Crown size={24} color={cleared ? '#FFFFFF' : hue.deep} strokeWidth={2.4} />
        ) : (
          <AppText variant="heading" color={cleared ? '#FFFFFF' : hue.deep} style={{ fontFamily: fonts.black }}>
            {level.number}
          </AppText>
        )}
      </Bouncy>
      <View style={styles.nodeStars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            size={11}
            color={n <= stars ? palette.sunshine.deep : colors.border}
            fill={n <= stars ? palette.sunshine.base : 'transparent'}
          />
        ))}
      </View>
    </View>
  );
}

/** A soft ring that breathes out from the next level to play, so it's easy to spot. */
function PulseRing({ size, color }: { size: number; color: string }) {
  const reduceMotion = useReduceMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(t);
      t.value = 0.35;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(t);
  }, [reduceMotion, t]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - t.value),
    transform: [{ scale: 1 + t.value * 0.45 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pulse,
        { width: size, height: size, borderRadius: size / 2, borderColor: color, top: (74 - 15 - size) / 2 },
        ring,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  pulse: { position: 'absolute', borderWidth: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  continue: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  chapterHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  landRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
  },
  landLocked: { backgroundColor: colors.surface, borderColor: colors.border, opacity: 0.75 },
  landBadge: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  miniStars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  path: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  pathLine: { position: 'absolute', left: 24, right: 29, top: 26, height: 4, borderRadius: 2 },
  nodeWrap: { alignItems: 'center', gap: 4, minHeight: 74, justifyContent: 'center' },
  node: { alignItems: 'center', justifyContent: 'center' },
  nodeStars: { flexDirection: 'row', gap: 1 },
});
