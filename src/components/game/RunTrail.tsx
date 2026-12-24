import { Flag, Trophy } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius, type Hue } from '@/theme/tokens';
import { Student } from '../Student';
import { AppText } from '../ui/AppText';
import { LOOK, type FeedbackState } from './FeedbackToast';
import { stepAt } from './steps';

/** Where the flag stands before a game has a best score. */
export const FIRST_GOAL = 150;

/** A run is a row of small steps. How far one goes, as a part of the student's size, and how long it takes. */
const STRIDE = 0.2;
const STEP_MS = 130;
const MOST_STEPS = 6;
/** First a jump for joy, and then it runs. */
const JOY_MS = 180;

/** The student stands in the middle of a wider picture: this much of it is free on the right. */
const FREE = 0.24;
/** Room for the flag at the end. */
const FLAG = 34;
/** The most room for the words, so that they stay near the student on wide screens. */
const WORDS = 230;

/**
 * The student's run in a solo round (with Mo, where there is room): every point moves them closer to a flag at your best
 * score. Passing it turns the flag into a trophy. It only ever shows progress, never a loss.
 */
export function RunTrail({
  score,
  best,
  right,
  hue,
  says,
  tip,
  short = false,
}: {
  score: number;
  /** Best score before this round; 0 when there is none yet. */
  best: number;
  /** Right answers so far: each one is a jump for joy. */
  right: number;
  hue: Hue;
  /** A friendly word after an answer. It stands beside the student, where there is more room, and never covers it. */
  says?: FeedbackState | null;
  /** Something to explain instead, before the first answer. */
  tip?: string;
  short?: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const goal = best || FIRST_GOAL;
  const done = score > 0 && score >= goal;
  const [width, setWidth] = useState(0);
  const size = short ? 46 : 72;
  const target = Math.min(1, score / goal) * Math.max(0, width - size - FLAG);
  const from = useSharedValue(0);
  const to = useSharedValue(0);
  const steps = useSharedValue(1);
  /** From 0 (it starts to run) to 1 (it is there). */
  const go = useSharedValue(1);
  useEffect(() => {
    // From where it is right now, also when it is still running
    const here = from.get() + (to.get() - from.get()) * stepAt(go.get(), steps.get()).way;
    const count = Math.max(2, Math.min(MOST_STEPS, Math.round(Math.abs(target - here) / (size * STRIDE))));
    from.set(here);
    to.set(target);
    steps.set(count);
    go.set(reduceMotion || here === target ? 1 : 0);
    if (!reduceMotion && here !== target)
      go.set(withDelay(JOY_MS, withTiming(1, { duration: count * STEP_MS, easing: Easing.linear })));
  }, [target, size, reduceMotion, from, to, steps, go]);
  const run = useAnimatedStyle(() => {
    const { way, up, foot } = stepAt(go.get(), steps.get());
    // It leans forward while it runs, and stands straight again with the last step
    const lean = Math.min(1, go.get() * steps.get(), (1 - go.get()) * steps.get());
    return {
      transform: [
        { translateX: from.get() + (to.get() - from.get()) * way },
        { translateY: -up * size * 0.075 },
        { rotate: `${5 * lean + foot * 5 * up}deg` },
      ],
    };
  });
  const path = useAnimatedStyle(() => ({
    width: from.get() + (to.get() - from.get()) * stepAt(go.get(), steps.get()).way + size * 0.5,
  }));
  // The words stand still where the student does not come: in front of this run, or behind it if there is more room.
  const beside = useAnimatedStyle(() => {
    const behind = Math.min(from.get(), to.get());
    const front = Math.max(from.get(), to.get()) + size * (1 - FREE);
    const room = Math.max(behind, width - FLAG - front);
    const wide = Math.max(0, Math.min(WORDS, room));
    return { left: room > behind ? front : behind - wide, width: wide };
  });
  const Goal = done ? Trophy : Flag;
  const look = tip ? null : says ? LOOK[says.tone] : null;
  const words = tip ?? says?.text;
  const long = (words?.length ?? 0) > 16;

  return (
    <View style={{ height: size }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View
        style={StyleSheet.absoluteFill}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={
          done
            ? best
              ? 'You passed your best score!'
              : 'First goal reached!'
            : best
              ? `Your best is ${best}`
              : `First goal: ${goal}`
        }
        accessibilityValue={{ min: 0, max: goal, now: Math.min(score, goal) }}>
        <View style={[styles.lane, { backgroundColor: palette[hue].deep }]}>
          <Animated.View style={[styles.done, { backgroundColor: palette[hue].base }, path]} />
        </View>
        <View style={styles.goal}>
          {/* The sign makes room when the student comes close, and on small phones also for the words. */}
          {score / goal < 0.55 && !(short && words) ? (
            <View style={styles.sign}>
              <AppText variant="caption" style={{ fontFamily: fonts.black }} numberOfLines={1}>
                {best ? `Best ${best}` : `Goal ${goal}`}
              </AppText>
            </View>
          ) : null}
          <Animated.View key={String(done)} entering={reduceMotion ? undefined : ZoomIn.springify().damping(8)}>
            <Goal
              size={short ? 24 : 30}
              color={done ? palette.sunshine.deep : palette[hue].deep}
              fill={done ? palette.sunshine.base : palette.coral.base}
              strokeWidth={2.4}
            />
          </Animated.View>
        </View>
        <Animated.View style={[styles.runner, run]}>
          <Student size={size} mo={!short} animated={false} cheerKey={right} mood={done ? 'excited' : 'happy'} />
        </Animated.View>
      </View>
      <Animated.View
        style={[styles.words, short && { top: -4 }, beside]}
        accessibilityLiveRegion="polite"
        pointerEvents="none">
        {words ? (
          <Animated.View
            key={says?.id ?? 'tip'}
            entering={reduceMotion ? undefined : ZoomIn.springify().damping(12).stiffness(240)}
            style={[styles.bubble, { backgroundColor: look?.bg ?? colors.surface }, tip ? styles.tip : null]}>
            {look ? <look.icon size={15} color={look.fg} strokeWidth={3.2} /> : null}
            <AppText
              variant="caption"
              color={look?.fg ?? colors.text}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.word, long && styles.longer]}>
              {words}
            </AppText>
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  lane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 9,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  done: { height: 9, borderRadius: radius.pill },
  // It leans over its feet
  runner: { position: 'absolute', left: 0, bottom: 3, transformOrigin: '50% 94%' },
  goal: { position: 'absolute', right: 4, bottom: 8, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  sign: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 1,
  },
  words: {
    position: 'absolute',
    top: 0,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    minHeight: 30,
    maxHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 15,
  },
  tip: { borderWidth: 2, borderColor: palette.lavender.base },
  word: { fontFamily: fonts.black, fontSize: 14, lineHeight: 17, flexShrink: 1 },
  longer: { fontSize: 13, lineHeight: 16 },
});
