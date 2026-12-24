import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInRight, useAnimatedStyle } from 'react-native-reanimated';

import { AnswerMark, ANSWER_LOOK, STATE_LABEL, useAnswerMotion } from '@/components/game/answerLook';
import { ColorSymbol } from '@/components/game/ColorSymbol';
import { Mo } from '@/components/Mo';
import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { SparkBurst } from '@/components/ui/SparkBurst';
import { LAND } from '@/components/world/art';
import { WAKE_PUZZLES, type WakeOption } from '@/guide/wakeMo';
import { useReduceMotion } from '@/hooks/useMotion';
import { answerFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { useGlide } from './useGlide';

/** How long a right answer stays up before the next puzzle. */
const NEXT_MS = 1100;

/** The clouds around Mo. Each puzzle blows a third of them away. */
const PUFFS = [
  { x: 0.24, y: 0.2, size: 0.95, goes: -1, solved: 3 },
  { x: 0.76, y: 0.17, size: 1, goes: 1, solved: 1 },
  { x: 0.2, y: 0.76, size: 0.95, goes: -1, solved: 2 },
  { x: 0.84, y: 0.74, size: 1, goes: 1, solved: 3 },
  { x: 0.52, y: 0.95, size: 1.1, goes: 1, solved: 2 },
] as const;

/**
 * The first thing a new player does: three tiny puzzles that lift the fog from Mo.
 * No clock and no score. A wrong tile steps aside, and the others are still there to try.
 */
export function WakeMo({ onAwake }: { onAwake: () => void }) {
  const { height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const short = height < 700;
  const [solved, setSolved] = useState(0);
  /** The puzzle on the screen. It stays a moment after it is solved. */
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<readonly number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const puzzle = WAKE_PUZZLES[at];
  const done = solved > at;
  const pick = (i: number) => {
    if (done || wrong.includes(i)) return;
    const right = i === puzzle.answer;
    answerFeedback(right, solved + 1);
    if (!right) return setWrong([...wrong, i]);
    setSolved(at + 1);
    timer.current = setTimeout(() => {
      if (at + 1 === WAKE_PUZZLES.length) return onAwake();
      setWrong([]);
      setAt(at + 1);
    }, NEXT_MS);
  };

  const scene = short ? 176 : 260;
  /** Mo's part of the picture, at the right. The student stands at the left. */
  const across = scene * 1.14;
  const mo = scene * 0.66;
  const says = done ? puzzle.after : wrong.length > 0 ? 'Nearly! Try another one.' : null;
  return (
    <View style={{ alignSelf: 'stretch', gap: short ? spacing.xs : spacing.md }}>
      <View style={{ gap: 2 }}>
        <AppText variant={short ? 'heading' : 'title'} center style={{ fontFamily: fonts.black }}>
          Oh no! Mo is lost in the fog
        </AppText>
        <AppText variant={short ? 'label' : 'body'} center color={colors.textMuted}>
          Thinking clears it. Solve three little puzzles to wake Mo up.
        </AppText>
      </View>

      <View
        style={[styles.scene, { height: scene }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Mo, asleep in the fog. ${solved} of ${WAKE_PUZZLES.length} puzzles solved.`}>
        <View style={{ width: across, height: scene }}>
          <View style={[styles.mo, { left: (across - mo) / 2, top: scene * 0.2 }]}>
            <SparkBurst trigger={solved} size={scene * 1.1} />
            <Mo mood="lost" size={mo} animated={false} />
          </View>
          {/* The color comes back little by little. */}
          <Awake part={solved / WAKE_PUZZLES.length} left={(across - mo) / 2} top={scene * 0.2} size={mo} />
          {PUFFS.map((p, i) => (
            <Puff key={i} {...p} gone={solved >= p.solved} width={across} height={scene} />
          ))}
        </View>
        <View style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <Student mood={done ? 'excited' : 'curious'} size={scene * 0.56} mo={false} cheerKey={solved} />
        </View>
      </View>

      <Animated.View
        key={at}
        entering={reduceMotion ? undefined : FadeInRight.duration(300)}
        style={[styles.card, short && { padding: spacing.sm, gap: spacing.xs }]}>
        <View style={styles.steps} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {WAKE_PUZZLES.map((_, i) => (
            <View key={i} style={[styles.step, i < solved && { backgroundColor: colors.success }]} />
          ))}
        </View>
        <AppText variant="title" center style={{ fontFamily: fonts.black }}>
          {puzzle.ask}
        </AppText>
        {puzzle.row ? (
          <View
            style={styles.row}
            accessible
            accessibilityLabel={`${puzzle.row.map((o) => o.label).join(', ')}, and then?`}>
            {puzzle.row.map((o, i) => (
              <ColorSymbol key={i} {...o.shape!} size={34} />
            ))}
            <View style={styles.gap}>
              {done ? (
                <ColorSymbol {...puzzle.options[puzzle.answer].shape!} size={28} />
              ) : (
                <AppText variant="heading" color={palette.lavender.deep} style={{ fontFamily: fonts.black }}>
                  ?
                </AppText>
              )}
            </View>
          </View>
        ) : null}
        <View style={styles.tiles}>
          {puzzle.options.map((o, i) => (
            <Tile
              key={o.label}
              option={o}
              state={done ? (i === puzzle.answer ? 'correct' : 'dimmed') : wrong.includes(i) ? 'wrong' : 'idle'}
              onPress={() => pick(i)}
            />
          ))}
        </View>
        <AppText
          variant="label"
          center
          accessibilityLiveRegion="polite"
          color={done ? colors.success : colors.gentle}
          style={{ fontFamily: fonts.black, minHeight: 20 }}>
          {says}
        </AppText>
      </Animated.View>
    </View>
  );
}

function Tile({
  option,
  state,
  onPress,
}: {
  option: WakeOption;
  state: 'idle' | 'correct' | 'wrong' | 'dimmed';
  onPress: () => void;
}) {
  const look = ANSWER_LOOK[state];
  const motion = useAnswerMotion(state);
  return (
    <Animated.View style={[{ flex: 1, opacity: state === 'dimmed' || state === 'wrong' ? 0.55 : 1 }, motion]}>
      <Chunky
        color={look.bg}
        edge={look.border}
        outline={look.border}
        sound={false}
        disabled={state !== 'idle'}
        accessibilityLabel={`${option.label}${STATE_LABEL[state]}`}
        onPress={onPress}
        faceStyle={styles.tile}>
        {option.shape ? (
          <ColorSymbol {...option.shape} size={44} />
        ) : (
          <AppText variant="display" color={look.fg} style={{ fontFamily: fonts.black }}>
            {option.label}
          </AppText>
        )}
      </Chunky>
      <AnswerMark state={state} />
    </Animated.View>
  );
}

/** The bright Mo over the gray one, stronger with every puzzle. */
function Awake({ part, left, top, size }: { part: number; left: number; top: number; size: number }) {
  const t = useGlide(part, { ms: 700 });
  // Until the last puzzle only a little color shows, so the sleeping face stays in charge.
  const style = useAnimatedStyle(() => ({ opacity: t.get() >= 0.99 ? 1 : t.get() * t.get() * 0.5 }));
  return (
    <Animated.View style={[styles.mo, { left, top }, style]}>
      <Mo mood="excited" size={size} animated={part === 1} cheerKey={part === 1 ? 1 : 0} />
    </Animated.View>
  );
}

function Puff({
  x,
  y,
  size,
  goes,
  gone,
  width,
  height,
}: {
  x: number;
  y: number;
  size: number;
  goes: 1 | -1;
  gone: boolean;
  width: number;
  height: number;
}) {
  const away = useGlide(gone ? 1 : 0, { ms: 800 });
  const w = height * 0.62 * size;
  const h = (w * LAND.fog.h) / LAND.fog.w;
  const style = useAnimatedStyle(() => ({
    opacity: 0.92 * (1 - away.get()),
    transform: [
      { translateX: goes * away.get() * width * 0.6 },
      { translateY: -away.get() * height * 0.15 },
      { scale: 1 + away.get() * 0.3 },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x * width - w / 2, top: y * height - h / 2, width: w, height: h }, style]}>
      <Image source={LAND.fog.source} contentFit="fill" style={{ width: '100%', height: '100%' }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: { alignItems: 'flex-end', alignSelf: 'center', width: '100%', maxWidth: 380 },
  mo: { position: 'absolute' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2.5,
    borderColor: palette.lavender.base,
    padding: spacing.md,
    gap: spacing.sm,
  },
  steps: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  step: { width: 26, height: 8, borderRadius: 4, backgroundColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  gap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: palette.lavender.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { minHeight: 68, alignItems: 'center', justifyContent: 'center' },
});
