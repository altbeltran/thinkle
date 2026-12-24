import {
  ChevronRight,
  Clock,
  Crown,
  FastForward,
  Gamepad2,
  Gauge,
  Heart,
  Shield,
  Star,
  Swords,
  Wind,
  X,
} from 'lucide-react-native';
import { useEffect, useState, type ComponentType } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { MATCH_MONSTER, Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic } from '@/lib/feedback';
import { attackMs } from '@/story/attacks';
import { getMonster, type MonsterDef } from '@/monsters/catalog';
import { type Chapter, type StoryLevel, type StoryLine } from '@/story/chapters';
import { colors, fonts, palette, radius, shadows, spacing } from '@/theme/tokens';
import { Monster } from './Monster';

const DIFFICULTY_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

/** The Brain Fog before you meet him: only a shape in the fog. */
const VOICE = getMonster('muddle');

export interface StorySceneProps {
  level: StoryLevel;
  chapter: Chapter;
  monster: MonsterDef;
  lines: StoryLine[];
  /** Names of the games in this level, in order. */
  games: string[];
  bestStars: number;
  onClose: () => void;
  onFight: () => void;
}

/**
 * The pre-battle story as a one-screen comic: you and Mo face the monster,
 * one line of dialogue at a time in a fixed box at the bottom. Tap the box (or
 * Next) to continue, Skip to jump to the last line. Nothing scrolls, and the
 * characters shrink on short screens so everything stays in view.
 */
export function StoryScene({ level, chapter, monster, lines, games, bestStars, onClose, onFight }: StorySceneProps) {
  const [index, setIndex] = useState(0);
  const { width, height } = useWindowDimensions();
  const [sceneHeight, setSceneHeight] = useState(0);
  const reduceMotion = useReduceMotion();
  const hue = palette[chapter.hue];
  const line = lines[index];
  const last = index >= lines.length - 1;
  const moSpeaking = line.who === 'mo';
  const across: MonsterDef = line.who === 'voice' ? VOICE : monster;

  // Characters fill the space left over by the dialogue: big on tall phones, compact on small ones.
  // You and the monster look the same size, and both fit beside "VS" on narrow screens.
  const labelSpace = level.boss ? 64 : 34;
  const available = sceneHeight > 0 ? sceneHeight - labelSpace : (height - 520) * 0.75;
  const widest = (Math.min(width, 480) - 2 * spacing.lg - 56) / (1 + MATCH_MONSTER);
  const monsterSize = Math.round(Math.max(72, Math.min(172, widest, available / MATCH_MONSTER)));
  const studentSize = Math.round(monsterSize * MATCH_MONSTER);

  // Whoever is waiting to talk is a little dimmed (never smaller, so the two always match).
  const mo = useSharedValue(moSpeaking ? 1 : 0);
  const text = useSharedValue(1);
  useEffect(() => {
    const target = moSpeaking ? 1 : 0;
    mo.value = reduceMotion ? target : withTiming(target, { duration: 220 });
    if (!reduceMotion) {
      text.value = 0;
      text.value = withTiming(1, { duration: 200 });
    }
  }, [index, moSpeaking, reduceMotion, mo, text]);
  const moStyle = useAnimatedStyle(() => ({
    opacity: 0.5 + mo.value * 0.5,
  }));
  const monsterStyle = useAnimatedStyle(() => ({
    opacity: 1 - mo.value * 0.5,
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateY: (1 - text.value) * 4 }],
  }));

  const BossIcon = level.boss === 'final' ? Crown : Shield;
  // Four game names only fit side by side on wider phones.
  const longList = games.length > 3 && width < 390;

  const next = () => {
    if (last) return;
    haptic('tap');
    setIndex((i) => Math.min(i + 1, lines.length - 1));
  };
  const speaker = moSpeaking ? 'Mo' : across.name;
  const speakerColor = moSpeaking ? palette.lavender.deep : hue.deep;

  return (
    <Screen background={hue.soft} scroll={false} contentStyle={{ gap: spacing.md }}>
      {/* Top bar */}
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to the story map"
          onPress={onClose}
          hitSlop={6}
          style={styles.round}>
          <X size={24} color={colors.text} strokeWidth={2.6} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={hue.deep} numberOfLines={1} style={{ fontFamily: fonts.black }}>
            {`Level ${level.number} of ${chapter.levels.length}`}
          </AppText>
          <AppText variant="heading" numberOfLines={2} style={{ fontSize: 18, lineHeight: 22 }}>
            {level.title}
          </AppText>
        </View>
        {!last ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip the story"
            accessibilityHint="Jumps to the last line, ready to fight"
            onPress={() => setIndex(lines.length - 1)}
            hitSlop={6}
            style={[styles.skip, { borderColor: hue.base }]}>
            <AppText variant="label" color={hue.deep} style={{ fontFamily: fonts.heavy }}>
              Skip
            </AppText>
            <FastForward size={14} color={hue.deep} fill={hue.deep} />
          </Pressable>
        ) : null}
      </View>

      {/* Scene: you and Mo on the left, the monster on the right */}
      <View style={styles.scene} onLayout={(e) => setSceneHeight(e.nativeEvent.layout.height)}>
        {level.boss ? (
          <View style={[styles.bossTag, { backgroundColor: hue.deep }]}>
            <BossIcon size={14} color="#FFFFFF" />
            <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
              {level.boss === 'final' ? 'FINAL BOSS' : 'MINI-BOSS'}
            </AppText>
          </View>
        ) : null}
        <View style={styles.cast}>
          <Animated.View needsOffscreenAlphaCompositing style={[styles.actor, moStyle]}>
            <Student mood={moSpeaking ? 'encouraging' : 'curious'} size={studentSize} animated={moSpeaking} />
            <AppText variant="label" color={palette.lavender.deep} style={{ fontFamily: fonts.black }}>
              You & Mo
            </AppText>
          </Animated.View>
          <AppText
            color={hue.deep}
            style={[styles.vs, { fontSize: Math.max(18, monsterSize / 6) }, line.who === 'voice' && { opacity: 0 }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            VS
          </AppText>
          <Animated.View style={[styles.actor, monsterStyle]}>
            <Monster monster={across} size={monsterSize} animated={!moSpeaking} unknown={line.who === 'voice'} />
            <AppText variant="label" numberOfLines={1} style={{ fontFamily: fonts.black }}>
              {across.name}
            </AppText>
          </Animated.View>
        </View>
      </View>

      {/* What the fight is: compact chips instead of a tall card */}
      <View style={styles.chips}>
        <Chip
          icon={Gamepad2}
          color={hue.deep}
          text={longList ? `${games.length} games in one fight` : games.join(' → ')}
          label={`Game: ${games.join(', then ')}`}
        />
        <Chip icon={Heart} color={hue.deep} text={`${level.hp} hits`} label={`${level.hp} hits to clear the fog`} />
        <Chip
          icon={Clock}
          color={hue.deep}
          text={`${Math.round(level.timeMs / 1000)}s`}
          label={`${Math.round(level.timeMs / 1000)} seconds`}
        />
        <Chip
          icon={Gauge}
          color={hue.deep}
          text={DIFFICULTY_LABEL[level.difficulty]}
          label={`${DIFFICULTY_LABEL[level.difficulty]} level`}
        />
        <Chip
          icon={Wind}
          color={hue.deep}
          text={`−${attackMs(level) / 1000}s attacks`}
          label={`Fog attacks take ${attackMs(level) / 1000} seconds. Right answers win time back.`}
        />
        {bestStars > 0 ? (
          <Chip
            icon={Star}
            color={palette.sunshine.deep}
            text={`${bestStars}/3`}
            label={`Your best: ${bestStars} of 3 stars`}
          />
        ) : null}
      </View>

      {/* Dialogue box: one line at a time, tap to continue */}
      <Pressable
        onPress={next}
        disabled={last}
        accessibilityRole={last ? 'text' : 'button'}
        accessibilityLabel={`${speaker} says: ${line.text}`}
        accessibilityHint={last ? undefined : 'Shows the next line'}
        style={[
          styles.box,
          shadows.soft,
          { borderColor: moSpeaking ? palette.lavender.base : hue.base },
          moSpeaking ? styles.boxLeft : styles.boxRight,
        ]}>
        <View
          style={[
            styles.nameTag,
            { backgroundColor: speakerColor },
            moSpeaking ? styles.nameTagLeft : styles.nameTagRight,
          ]}>
          <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
            {speaker}
          </AppText>
        </View>
        <Animated.View style={textStyle}>
          <AppText variant="body" style={styles.line} accessibilityLiveRegion="polite">
            {line.text}
          </AppText>
        </Animated.View>
        <View style={styles.boxFoot}>
          <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {lines.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i <= index ? speakerColor : colors.border },
                  i === index && styles.dotNow,
                ]}
              />
            ))}
          </View>
          {!last ? (
            <AppText variant="caption" color={colors.textMuted}>
              Tap to continue
            </AppText>
          ) : (
            <AppText variant="caption" color={colors.textMuted}>
              {level.boss ? 'They switch games as the fog clears!' : 'Right answers win time back!'}
            </AppText>
          )}
        </View>
      </Pressable>

      {last ? (
        <Button
          label={level.boss === 'final' ? 'Face the Brain Fog!' : level.boss ? 'Take on the mini-boss!' : 'Fight!'}
          icon={Swords}
          hue={chapter.hue}
          size="lg"
          onPress={onFight}
        />
      ) : (
        <Button label="Next" iconRight={ChevronRight} variant="secondary" hue={chapter.hue} size="lg" onPress={next} />
      )}
    </Screen>
  );
}

function Chip({
  icon: Icon,
  color,
  text,
  label,
}: {
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  color: string;
  text: string;
  label: string;
}) {
  return (
    <View style={styles.chip} accessible accessibilityLabel={label}>
      <Icon size={15} color={color} strokeWidth={2.5} />
      <AppText variant="caption" style={{ fontFamily: fonts.heavy }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  scene: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  bossTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  cast: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.xs, width: '100%' },
  actor: { alignItems: 'center', flexShrink: 1 },
  vs: { fontFamily: fonts.black, alignSelf: 'center', opacity: 0.6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  box: {
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
    marginTop: 10,
  },
  boxLeft: { borderTopLeftRadius: 6 },
  boxRight: { borderTopRightRadius: 6 },
  nameTag: {
    position: 'absolute',
    top: -13,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  nameTagLeft: { left: 14 },
  nameTagRight: { right: 14 },
  // Room for three lines so the box doesn't jump as lines change.
  line: { fontFamily: fonts.bold, minHeight: 23 * 3 },
  boxFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotNow: { width: 16 },
});
