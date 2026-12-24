import { Check, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { ColorSymbol } from '@/components/game/ColorSymbol';
import { AppText } from '@/components/ui/AppText';
import type { DeskToken, RivalQuestion } from '@/duel/rivalQuestions';
import { getColor } from '@/games/colors';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

export type DeskStatus = 'thinking' | 'right' | 'wrong';

export interface DeskState {
  /** Changes for every new question, restarting the think bar. */
  id: number;
  question: RivalQuestion;
  status: DeskStatus;
  /** How long the rival will think about this question. */
  thinkMs: number;
}

const STAGE = '#2B2A44';

function Chip({ colorKey, colorHelper }: { colorKey: string; colorHelper: boolean }) {
  const c = getColor(colorKey);
  return (
    <View style={[styles.chip, { backgroundColor: c.hex }]}>
      {colorHelper ? <ColorSymbol symbol={c.symbol} size={11} /> : null}
    </View>
  );
}

function Token({ token, colorHelper, narrow }: { token: DeskToken; colorHelper: boolean; narrow: boolean }) {
  if (token.inkKey) {
    // Ink Trick word: printed in its ink color on the dark stage, like in the game.
    return (
      <View style={styles.inkPill}>
        <AppText
          variant="label"
          color={getColor(token.inkKey).hex}
          style={{ fontFamily: fonts.black, letterSpacing: 0.5 }}>
          {token.text}
        </AppText>
        {colorHelper ? <ColorSymbol symbol={getColor(token.inkKey).symbol} size={11} /> : null}
      </View>
    );
  }
  return (
    <View style={styles.token}>
      {token.chipKey ? <Chip colorKey={token.chipKey} colorHelper={colorHelper} /> : null}
      {token.text ? (
        <AppText
          variant="label"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            { fontFamily: fonts.heavy, color: colors.text },
            token.text.length > 10 && { fontSize: narrow ? 11 : 12.5 },
          ]}>
          {token.text}
        </AppText>
      ) : null}
    </View>
  );
}

function Dot({ t, i, still }: { t: SharedValue<number>; i: number; still: boolean }) {
  const style = useAnimatedStyle(() => {
    const lit = !still && (t.value * 3 - i + 3) % 3 < 1;
    return { opacity: still ? 0.6 : lit ? 1 : 0.3, transform: [{ translateY: lit ? -2 : 0 }] };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

function ThinkingDots({ still }: { still: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) {
      cancelAnimation(t);
      t.value = 0;
      return;
    }
    t.value = withRepeat(
      withSequence(withTiming(1, { duration: 900, easing: Easing.linear }), withTiming(0, { duration: 0 })),
      -1,
    );
    return () => cancelAnimation(t);
  }, [still, t]);
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} t={t} i={i} still={still} />
      ))}
    </View>
  );
}

/**
 * A little window onto the rival's side of the duel, shown under its power bar:
 * the question it is working on, a bar that fills while it thinks, then the answer
 * it gave (right or wrong).
 */
export function RivalDesk({
  name,
  desk,
  paused,
  colorHelper,
}: {
  name: string;
  desk: DeskState | null;
  paused: boolean;
  colorHelper: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const narrow = useWindowDimensions().width < 350;
  const progress = useSharedValue(0);
  const pop = useSharedValue(1);
  const status = desk?.status ?? 'thinking';
  const deskId = desk?.id ?? 0;
  const thinkMs = desk?.thinkMs ?? 0;

  // Think bar: fills over exactly the time the rival takes on this question.
  useEffect(() => {
    if (!deskId) return;
    if (status !== 'thinking') {
      cancelAnimation(progress);
      progress.value = 1;
      return;
    }
    if (paused) {
      cancelAnimation(progress);
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: thinkMs, easing: Easing.linear });
    return () => cancelAnimation(progress);
  }, [deskId, status, thinkMs, paused, progress]);

  // The answer pops in.
  useEffect(() => {
    if (status === 'thinking' || reduceMotion) {
      pop.value = 1;
      return;
    }
    pop.value = 0.6;
    pop.value = withSpring(1, { damping: 9, stiffness: 260 });
  }, [status, deskId, reduceMotion, pop]);

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const q = desk?.question;
  const answer = q ? (status === 'wrong' ? q.wrong : q.right) : null;
  // Where the word names the color, very small phones can do without the square beside it.
  const named = narrow && !!answer?.chipKey && answer.text === getColor(answer.chipKey).name;
  const a11y = !q
    ? `${name} is getting ready.`
    : status === 'thinking'
      ? `${name} is solving: ${q.spoken} Thinking.`
      : `${name} answered ${answer!.text}. ${status === 'right' ? 'Correct.' : 'Not quite.'}`;

  return (
    <View style={styles.desk} accessible accessibilityLabel={a11y}>
      <View style={styles.row}>
        <View style={styles.prompt}>
          {q ? q.prompt.map((t, i) => <Token key={i} token={t} colorHelper={colorHelper} narrow={narrow} />) : null}
        </View>
        {status === 'thinking' || !answer ? (
          <View style={[styles.answer, styles.answerThinking]}>
            <ThinkingDots still={reduceMotion || paused} />
          </View>
        ) : (
          <Animated.View
            style={[
              styles.answer,
              narrow && { paddingHorizontal: 7 },
              status === 'right' ? styles.answerRight : styles.answerWrong,
              popStyle,
            ]}>
            {status === 'right' ? (
              <Check size={14} color={colors.success} strokeWidth={3.5} />
            ) : (
              <X size={14} color={colors.textMuted} strokeWidth={3.5} />
            )}
            {answer.chipKey && !named ? <Chip colorKey={answer.chipKey} colorHelper={colorHelper} /> : null}
            <AppText
              variant="label"
              numberOfLines={1}
              adjustsFontSizeToFit
              color={status === 'right' ? colors.success : colors.textMuted}
              style={[
                { fontFamily: fonts.black, flexShrink: 1 },
                narrow && { fontSize: 12 },
                status === 'wrong' && { textDecorationLine: 'line-through' },
              ]}>
              {answer.text}
            </AppText>
          </Animated.View>
        )}
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.fill, barStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desk: {
    backgroundColor: palette.coral.soft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    paddingTop: 4,
    paddingBottom: 5,
    gap: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 26 },
  prompt: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  token: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  chip: {
    width: 16,
    height: 16,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(48,48,71,0.25)',
  },
  inkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: STAGE,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  answer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    maxWidth: '55%',
  },
  answerThinking: { backgroundColor: colors.surface, minWidth: 54, justifyContent: 'center' },
  answerRight: { backgroundColor: colors.successSoft },
  answerWrong: { backgroundColor: colors.surface },
  dots: { flexDirection: 'row', gap: 4, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.coral.deep },
  track: { height: 3, borderRadius: 2, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2, backgroundColor: palette.coral.base },
});
