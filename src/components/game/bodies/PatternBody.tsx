import { Check, Lightbulb, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { getColor } from '@/games/colors';
import { generatePatternRound, stoneId, type PatternPrompt, type PatternVariant } from '@/games/logic/patternLogic';
import { ANSWER_PAUSE_MS } from '@/games/pace';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { colors, fonts, palette, radius } from '@/theme/tokens';
import { Mo } from '../../Mo';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { STATE_LABEL, useAnswerMotion } from '../answerLook';
import { ColorSymbol } from '../ColorSymbol';
import { OptionGrid, Prompt, Round, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds, type OptionState } from '../useChoiceRounds';

const ASK: Record<PatternVariant, string> = {
  gap: 'Which number is missing?',
  shape: 'Which shape is missing?',
  odd: 'One stone is wrong. Tap it!',
};

/**
 * Pattern Path: stepping stones across a river. Put the missing stone in, or tap the one that
 * breaks the rule, and Mo hops all the way to the other side.
 */
export function PatternBody({ difficulty, paused, correctSoFar, onAnswer }: GameBodyProps) {
  const { round, roundKey, answer, stateOf, answered, wasCorrect } = useChoiceRounds<PatternPrompt>(
    () => generatePatternRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    { pause: ANSWER_PAUSE_MS['pattern-logic'] },
  );
  const { variant, rule, fix } = round.prompt;
  const { short } = useCompactLayout();
  const choose = (id: string) => {
    playSound('splash');
    answer(id);
  };

  return (
    <Round>
      {/* After the answer, the rule takes the question's place, so nothing on the screen moves. */}
      <View style={[styles.top, short && { height: 40 }]} accessibilityLiveRegion="polite">
        {answered ? (
          <View style={styles.rule}>
            <Lightbulb size={20} color={palette.grape.deep} />
            <AppText variant="label" color={palette.grape.deep} style={{ flexShrink: 1 }}>
              {`The rule: ${rule}${fix !== undefined ? `. It should be ${fix}.` : ''}`}
            </AppText>
          </View>
        ) : (
          <Prompt>{ASK[variant]}</Prompt>
        )}
      </View>
      <Stage scene="river" roundKey={roundKey} style={variant === 'odd' && { maxHeight: 520 }}>
        <Steps
          key={roundKey}
          prompt={round.prompt}
          filled={answered && variant !== 'odd' ? round.correctId : null}
          stateOf={stateOf}
          onTap={variant === 'odd' ? choose : undefined}
          disabled={paused}
          across={answered && wasCorrect}
        />
      </Stage>
      {variant === 'odd' ? null : (
        <OptionGrid columns={variant === 'shape' ? round.options.length : undefined}>
          {round.options.map((o) => (
            <AnswerButton
              key={`${roundKey}-${o.id}`}
              option={o}
              display={variant === 'shape' ? 'shape' : 'text'}
              state={stateOf(o.id)}
              onPress={() => choose(o.id)}
              big
              disabled={paused}
            />
          ))}
        </OptionGrid>
      )}
    </Round>
  );
}

/** Mo's size, and how long each hop takes. */
const MO = 40;
const HOP_MS = 105;

function Steps({
  prompt,
  filled,
  stateOf,
  onTap,
  disabled,
  across,
}: {
  prompt: PatternPrompt;
  /** The stone that belongs in the gap, once the question is over. */
  filled: string | null;
  stateOf: (id: string) => OptionState;
  /** Set when the stones themselves are the answers. */
  onTap?: (id: string) => void;
  disabled: boolean;
  across: boolean;
}) {
  const { items, missingIndex, variant } = prompt;
  const [box, setBox] = useState({ width: 0, height: 0 });
  const count = items.length;
  // The stones zigzag, so each one can be big enough to tap on a narrow phone.
  const size = Math.min(80, Math.round(box.height * 0.34), Math.floor((box.width * 1.7) / count));
  const room = box.height - size - MO * 0.55;
  const drop = Math.min(room, size * 1.5);
  const top = MO * 0.55 + (room - drop) / 2;
  const spots = items.map((_, i) => ({
    x: count > 1 ? (i * (box.width - size)) / (count - 1) : 0,
    y: top + (i % 2 === 0 ? drop : 0),
  }));
  const middle = spots.map((s) => `${s.x + size / 2} ${s.y + size / 2}`);
  const digits = Math.max(...items.map((v) => String(v ?? '').length));

  const spoken =
    variant === 'shape'
      ? items.map((v) => (v === null ? 'blank' : getColor(String(v)).symbol))
      : items.map((v) => v ?? 'blank');

  return (
    <View
      style={styles.path}
      onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      accessible={!onTap}
      accessibilityLabel={onTap ? undefined : `Path: ${spoken.join(', ')}`}>
      {box.width > 0 ? (
        <>
          <Svg width={box.width} height={box.height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path
              d={`M${middle.join(' L')}`}
              stroke="#FFFFFF"
              strokeOpacity={0.35}
              strokeWidth={4}
              strokeDasharray="3 9"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
          {items.map((v, i) => {
            const gap = i === missingIndex;
            const value = gap ? filled : v === null ? null : String(v);
            return (
              <Stone
                key={i}
                index={i}
                spot={spots[i]}
                size={size}
                value={value}
                shape={variant === 'shape'}
                gap={gap}
                fontSize={digits >= 3 ? 18 : 23}
                state={onTap ? stateOf(stoneId(i)) : 'idle'}
                onPress={onTap ? () => onTap(stoneId(i)) : undefined}
                disabled={disabled}
              />
            );
          })}
          <Hopper spots={spots} size={size} across={across} />
        </>
      ) : null}
    </View>
  );
}

function Stone({
  index,
  spot,
  size,
  value,
  shape,
  gap,
  fontSize,
  state,
  onPress,
  disabled,
}: {
  index: number;
  spot: { x: number; y: number };
  size: number;
  value: string | null;
  shape: boolean;
  gap: boolean;
  fontSize: number;
  state: OptionState;
  onPress?: () => void;
  disabled: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const motion = useAnswerMotion(state);
  const color = shape && value ? getColor(value) : null;
  const marked = state === 'correct' || state === 'reveal' || state === 'wrong';
  const Mark = state === 'wrong' ? X : Check;
  const edge = marked ? (state === 'wrong' ? palette.peach.base : palette.mint.base) : '#D8D3EC';
  const look = [
    styles.stone,
    { width: size, height: size * 0.92 },
    value === null
      ? styles.hole
      : shape
        ? { backgroundColor: colors.stage, borderColor: gap ? palette.sunshine.base : '#8E88B8' }
        : { backgroundColor: gap ? palette.sunshine.base : '#F5F3FB', borderColor: gap ? '#FFFFFF' : edge },
    state === 'dimmed' && { opacity: 0.6 },
  ];
  const face =
    value === null ? (
      <AppText color={palette.sunshine.base} style={{ fontFamily: fonts.black, fontSize: 24, lineHeight: 30 }}>
        ?
      </AppText>
    ) : color ? (
      <ColorSymbol symbol={color.symbol} size={size * 0.56} color={color.hex} />
    ) : (
      <AppText style={{ fontFamily: fonts.black, fontSize, lineHeight: fontSize + 7 }} numberOfLines={1}>
        {value}
      </AppText>
    );
  return (
    <Animated.View style={[styles.place, { left: spot.x, top: spot.y }, motion]}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Stone ${index + 1}: ${value}${STATE_LABEL[state]}`}
          accessibilityState={{ disabled: disabled || state !== 'idle' }}
          disabled={disabled || state !== 'idle'}
          onPress={onPress}
          hitSlop={3}
          style={({ pressed }) => [...look, pressed && { transform: [{ scale: 0.93 }] }]}>
          {face}
        </Pressable>
      ) : (
        // The missing stone lands with a little bounce.
        <Animated.View
          key={value ?? 'gap'}
          entering={gap && value !== null && !reduceMotion ? ZoomIn.springify().damping(10) : undefined}
          style={look}>
          {face}
        </Animated.View>
      )}
      {marked ? (
        <View style={[styles.mark, { backgroundColor: state === 'wrong' ? colors.gentle : colors.success }]}>
          <Mark size={13} color="#FFFFFF" strokeWidth={3.8} />
        </View>
      ) : null}
    </Animated.View>
  );
}

/** Mo waits on the first stone, and hops across the whole path after a right answer. */
function Hopper({ spots, size, across }: { spots: { x: number; y: number }[]; size: number; across: boolean }) {
  const reduceMotion = useReduceMotion();
  const at = spots.map((s) => ({ x: s.x + size / 2 - MO / 2, y: s.y - MO * 0.62 }));
  const step = useSharedValue(0);
  const last = at.length - 1;
  useEffect(() => {
    if (!across) return;
    step.set(
      reduceMotion ? last : withDelay(150, withTiming(last, { duration: HOP_MS * last, easing: Easing.linear })),
    );
  }, [across, last, reduceMotion, step]);
  const bow = useSharedValue(0);
  useEffect(() => {
    if (across && !reduceMotion)
      bow.set(
        withDelay(
          150 + HOP_MS * last,
          withSequence(withTiming(1, { duration: 110 }), withTiming(0, { duration: 140 })),
        ),
      );
  }, [across, last, reduceMotion, bow]);
  const style = useAnimatedStyle(() => {
    const s = step.get();
    const from = Math.min(last, Math.floor(s));
    const to = Math.min(last, from + 1);
    const part = s - from;
    return {
      transform: [
        { translateX: at[from].x + (at[to].x - at[from].x) * part },
        { translateY: at[from].y + (at[to].y - at[from].y) * part - Math.sin(part * Math.PI) * 14 - bow.get() * 12 },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.place, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Mo size={MO} animated={false} mood={across ? 'excited' : 'happy'} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  path: { alignSelf: 'stretch', flexGrow: 1, minHeight: 108 },
  place: { position: 'absolute', left: 0, top: 0 },
  stone: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderBottomWidth: 6,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 25,
  },
  hole: {
    backgroundColor: 'rgba(10,20,45,0.55)',
    borderStyle: 'dashed',
    borderWidth: 3,
    borderBottomWidth: 3,
    borderColor: palette.sunshine.base,
  },
  mark: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { height: 44, alignItems: 'center', justifyContent: 'center' },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: '#FFFFFF',
  },
});
