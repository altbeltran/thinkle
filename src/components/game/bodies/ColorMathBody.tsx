import { RotateCcw } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { getColor } from '@/games/colors';
import {
  dropsId,
  generateColorMathRound,
  rainbowBonus,
  type ColorMathPrompt,
  type ColoredEquation,
  type Paint,
} from '@/games/logic/colorMath';
import { displayText } from '@/games/logic/math';
import { ANSWER_PAUSE_MS } from '@/games/pace';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { ColorSymbol } from '../ColorSymbol';
import { OptionGrid, Prompt, Round, Stage, useStageHeight } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

/** Rainbow Math: solve the card in the right color, crack a color code, or fill the paint jar. */
export function ColorMathBody({ difficulty, paused, correctSoFar, colorHelper, onAnswer }: GameBodyProps) {
  const { round, roundKey, answer, stateOf, answered, wasCorrect, picked } = useChoiceRounds<ColorMathPrompt>(
    () => generateColorMathRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    {
      pause: ANSWER_PAUSE_MS['color-math'],
      bonus: (r) => rainbowBonus(r.prompt as ColorMathPrompt),
      taps: (r) => (r.prompt as ColorMathPrompt).drops ?? 1,
    },
  );
  const { variant, equations, targetColorKey, paints, row, goal, drops } = round.prompt;
  const [stageHeight, onStage] = useStageHeight();
  const tall = stageHeight >= 260;

  // The jar fills up drop by drop. This remembers what was poured in this question.
  const [jar, setJar] = useState<{ key: number; drops: string[] }>({ key: 0, drops: [] });
  const jarRef = useRef(jar);
  const poured = jar.key === roundKey ? jar.drops : [];
  const pour = (colorKey: string | null) => {
    if (paused || picked !== null) return;
    const now = jarRef.current.key === roundKey ? jarRef.current.drops : [];
    if (colorKey !== null && now.length >= drops!) return;
    const next = colorKey === null ? [] : [...now, colorKey];
    jarRef.current = { key: roundKey, drops: next };
    setJar(jarRef.current);
    if (colorKey !== null) playSound('splash');
    if (next.length === drops) answer(dropsId(next));
  };

  return (
    <Round>
      {variant === 'card' ? (
        <CardOrder colorKey={targetColorKey!} colorHelper={colorHelper} />
      ) : (
        <Prompt>{variant === 'code' ? 'Crack the color code!' : `Fill it to ${goal} with ${drops} drops`}</Prompt>
      )}
      <Stage scene="lab" roundKey={roundKey} onLayout={onStage}>
        {variant === 'card' ? (
          <Cards
            equations={equations!}
            target={targetColorKey!}
            answered={answered}
            colorHelper={colorHelper}
            tall={tall}
          />
        ) : variant === 'code' ? (
          <Code paints={paints!} row={row!} total={answered ? round.correctId : null} tall={tall} />
        ) : (
          <Jar
            key={roundKey}
            paints={paints!}
            goal={goal!}
            drops={drops!}
            poured={poured}
            height={Math.max(108, Math.min(250, Math.round(stageHeight * 0.62)))}
            // After a miss, the jar shows the drops that would have filled it.
            right={answered && !wasCorrect ? round.correctId.split('+') : null}
            onEmpty={poured.length > 0 && picked === null ? () => pour(null) : undefined}
          />
        )}
      </Stage>
      {variant === 'jar' ? (
        <View style={styles.drops}>
          {paints!.map((p) => (
            <DropButton
              key={`${roundKey}-${p.colorKey}`}
              paint={p}
              onPress={() => pour(p.colorKey)}
              disabled={paused || picked !== null}
              right={answered && round.correctId.split('+').includes(p.colorKey)}
            />
          ))}
        </View>
      ) : (
        <OptionGrid>
          {round.options.map((o) => (
            <AnswerButton
              key={`${roundKey}-${o.id}`}
              option={o}
              state={stateOf(o.id)}
              onPress={() => answer(o.id)}
              big
              disabled={paused}
            />
          ))}
        </OptionGrid>
      )}
    </Round>
  );
}

function CardOrder({ colorKey, colorHelper }: { colorKey: string; colorHelper: boolean }) {
  const target = getColor(colorKey);
  return (
    <View style={styles.orderRow} accessibilityLiveRegion="polite">
      <AppText variant="heading">Solve the</AppText>
      <View style={[styles.orderColor, { backgroundColor: target.hex }]}>
        {colorHelper ? <ColorSymbol symbol={target.symbol} size={18} /> : null}
        <AppText variant="heading" color={colors.stage} style={{ fontFamily: fonts.black }}>
          {target.name.toUpperCase()}
        </AppText>
      </View>
      <AppText variant="heading">sum</AppText>
    </View>
  );
}

function Cards({
  equations,
  target,
  answered,
  colorHelper,
  tall,
}: {
  equations: ColoredEquation[];
  target: string;
  answered: boolean;
  colorHelper: boolean;
  tall: boolean;
}) {
  const longest = Math.max(...equations.map((e) => e.text.length));
  const cardFont = longest <= 9 ? (tall ? 32 : 26) : longest <= 14 ? 22 : 19;
  return (
    <View style={styles.cards}>
      {equations.map((e) => {
        const c = getColor(e.colorKey);
        const isTarget = e.colorKey === target;
        return (
          <View
            key={e.colorKey}
            accessible
            accessibilityLabel={`${c.name} card: ${e.spoken}${answered ? ` equals ${e.answer}` : ''}`}
            style={[
              styles.card,
              {
                backgroundColor: c.hex,
                paddingVertical: tall ? 14 : 5,
                opacity: answered && !isTarget ? 0.55 : 1,
                borderWidth: answered && isTarget ? 3 : 0,
              },
            ]}>
            <View style={styles.cardName}>
              {colorHelper ? <ColorSymbol symbol={c.symbol} size={16} /> : null}
              <AppText variant="caption" color={colors.stage} style={{ fontFamily: fonts.heavy }}>
                {c.name}
              </AppText>
            </View>
            <AppText
              color={colors.stage}
              style={{
                flex: 1,
                fontFamily: fonts.black,
                fontSize: cardFont,
                lineHeight: Math.round(cardFont * 1.25),
              }}>
              {displayText(answered ? `${e.text} = ${e.answer}` : e.text)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** A drop of paint. Codes and jars always show its shape, because here the color is the question. */
function Drop({ colorKey, size }: { colorKey: string; size: number }) {
  const c = getColor(colorKey);
  return (
    <View style={{ width: size, height: size * 1.12, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg width={size} height={size * 1.12} viewBox="0 0 50 56" style={StyleSheet.absoluteFill}>
        <Path
          d="M25 2 Q30 14 40 25 Q48 35 44 43 Q38 54 25 54 Q12 54 6 43 Q2 35 10 25 Q20 14 25 2 Z"
          fill={c.hex}
          stroke="#FFFFFF"
          strokeOpacity={0.6}
          strokeWidth={2.5}
        />
      </Svg>
      <View style={{ marginBottom: size * 0.2 }}>
        <ColorSymbol symbol={c.symbol} size={size * 0.44} />
      </View>
    </View>
  );
}

const nameOf = (key: string) => getColor(key).name.toLowerCase();

function Code({ paints, row, total, tall }: { paints: Paint[]; row: string[]; total: string | null; tall: boolean }) {
  const size = tall ? (row.length > 3 ? 44 : 58) : row.length > 3 ? 36 : 40;
  return (
    <View
      style={[styles.code, tall && { gap: spacing.lg }]}
      accessible
      accessibilityLabel={`${paints.map((p) => `${nameOf(p.colorKey)} is ${p.value}`).join(', ')}. ${row
        .map(nameOf)
        .join(' plus ')} equals ${total ?? 'what'}?`}>
      <View style={styles.key}>
        {paints.map((p) => (
          <View key={p.colorKey} style={styles.keyItem}>
            <Drop colorKey={p.colorKey} size={tall ? 34 : 24} />
            <AppText color="#FFFFFF" style={styles.keyText}>
              {`= ${p.value}`}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.row}>
        {row.map((key, i) => (
          <View key={i} style={styles.rowItem}>
            {i > 0 ? (
              <AppText color="#FFFFFF" style={styles.rowText}>
                +
              </AppText>
            ) : null}
            <Drop colorKey={key} size={size} />
          </View>
        ))}
        <AppText color={total ? palette.sunshine.base : '#FFFFFF'} style={styles.rowText}>
          {`= ${total ?? '?'}`}
        </AppText>
      </View>
    </View>
  );
}

/** How much of the jar's height the goal line sits at. */
const JAR_FILL = 0.8;

function Jar({
  paints,
  goal,
  drops,
  poured,
  height,
  right,
  onEmpty,
}: {
  paints: Paint[];
  goal: number;
  drops: number;
  poured: string[];
  height: number;
  right: string[] | null;
  onEmpty?: () => void;
}) {
  const worth = (key: string) => paints.find((p) => p.colorKey === key)!.value;
  const inside = right ?? poured;
  const total = inside.reduce((sum, key) => sum + worth(key), 0);
  const full = total === goal && inside.length === drops;
  // Too much paint still shows, squeezed to the top of the glass.
  const unit = (height * JAR_FILL) / Math.max(goal, total);
  return (
    <View style={styles.jarRow}>
      <View style={styles.jarSide}>
        <AppText variant="caption" color="#D9D5F2">
          Goal
        </AppText>
        <AppText color={palette.sunshine.base} style={styles.jarNumber}>
          {goal}
        </AppText>
      </View>
      <View
        style={[
          styles.jar,
          { height, width: height > 170 ? 156 : 128 },
          full && { borderColor: palette.sunshine.base },
        ]}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${right ? 'The right drops: ' : ''}${
          inside.length ? inside.map((key) => `${nameOf(key)} ${worth(key)}`).join(', ') : 'The jar is empty'
        }. ${total} of ${goal}.`}>
        <View style={[styles.goalLine, { bottom: height * JAR_FILL * (goal / Math.max(goal, total)) }]} />
        {inside.map((key, i) => (
          <Layer
            key={`${right ? 'right' : 'mine'}-${i}`}
            colorKey={key}
            value={worth(key)}
            height={worth(key) * unit}
          />
        ))}
      </View>
      <View style={styles.jarSide}>
        <AppText variant="caption" color="#D9D5F2">
          {right ? 'Like this' : 'Now'}
        </AppText>
        <AppText color="#FFFFFF" style={styles.jarNumber}>
          {total}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Empty the jar"
          disabled={!onEmpty}
          onPress={onEmpty}
          hitSlop={8}
          style={[styles.empty, { opacity: onEmpty ? 1 : 0 }]}>
          <RotateCcw size={20} color="#FFFFFF" strokeWidth={2.8} />
        </Pressable>
      </View>
    </View>
  );
}

function Layer({ colorKey, value, height }: { colorKey: string; value: number; height: number }) {
  const reduceMotion = useReduceMotion();
  const c = getColor(colorKey);
  const h = useSharedValue(reduceMotion ? height : 0);
  useEffect(() => {
    // No bounce here: a full jar must never look too full.
    h.set(reduceMotion ? height : withTiming(height, { duration: 260, easing: Easing.out(Easing.cubic) }));
  }, [height, reduceMotion, h]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, h.get()) }));
  return (
    <Animated.View style={[styles.layer, { backgroundColor: c.hex }, style]}>
      {height >= 15 ? (
        <View style={styles.layerText}>
          <ColorSymbol symbol={c.symbol} size={height >= 24 ? 18 : 13} />
          <AppText
            variant={height >= 24 ? 'subheading' : 'caption'}
            color={colors.stage}
            style={{ fontFamily: fonts.black }}>
            {value}
          </AppText>
        </View>
      ) : null}
    </Animated.View>
  );
}

function DropButton({
  paint,
  onPress,
  disabled,
  right,
}: {
  paint: Paint;
  onPress: () => void;
  disabled: boolean;
  /** Part of the right answer, shown once the question is over. */
  right: boolean;
}) {
  const { short } = useCompactLayout();
  const reduceMotion = useReduceMotion();
  const dip = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: dip.get() * 6 }, { scale: 1 - dip.get() * 0.08 }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pour ${nameOf(paint.colorKey)}, ${paint.value}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => dip.set(reduceMotion ? 0 : withTiming(1, { duration: 60 }))}
      onPressOut={() => dip.set(reduceMotion ? 0 : withSpring(0, { damping: 8, stiffness: 300 }))}
      onPress={onPress}
      style={[styles.dropButton, right && { borderColor: colors.success }]}>
      <Animated.View style={style}>
        <Drop colorKey={paint.colorKey} size={short ? 42 : 54} />
      </Animated.View>
      <AppText style={{ fontFamily: fonts.black, fontSize: 22, lineHeight: 28 }}>{paint.value}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  orderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  orderColor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 1,
  },
  cards: { alignSelf: 'stretch', gap: spacing.xs },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    gap: 10,
    borderColor: '#FFFFFF',
  },
  cardName: { minWidth: 70, flexDirection: 'row', alignItems: 'center', gap: 4 },
  code: { alignItems: 'center', gap: spacing.sm },
  key: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 16,
    rowGap: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyText: { fontFamily: fonts.black, fontSize: 19, lineHeight: 26 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 7 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rowText: { fontFamily: fonts.black, fontSize: 30, lineHeight: 38 },
  jarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  jarSide: { width: 62, alignItems: 'center' },
  jarNumber: { fontFamily: fonts.black, fontSize: 32, lineHeight: 38 },
  empty: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  jar: {
    flexDirection: 'column-reverse',
    borderWidth: 4,
    borderTopWidth: 0,
    borderColor: 'rgba(255,255,255,0.75)',
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 3,
    borderStyle: 'dashed',
    borderColor: palette.sunshine.base,
    zIndex: 2,
  },
  layer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderTopWidth: 2,
    borderTopColor: 'rgba(255,255,255,0.7)',
  },
  layerText: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  drops: { flexDirection: 'row', gap: spacing.xs },
  dropButton: {
    flex: 1,
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 2.5,
    borderBottomWidth: 5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingTop: 8,
    paddingBottom: 4,
  },
});
