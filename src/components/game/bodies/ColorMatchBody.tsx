import { Check, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { getColor } from '@/games/colors';
import {
  POPPED_ALL,
  POPPED_WRONG,
  generateColorMatchRound,
  hueBonus,
  hueTaps,
  type ColorMatchPrompt,
} from '@/games/logic/colorMatch';
import { createRng } from '@/games/rng';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound } from '@/lib/feedback';
import { colors, fonts, palette } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { SparkBurst } from '../../ui/SparkBurst';
import { STATE_LABEL } from '../answerLook';
import { bubbleLayout, type BubbleSpot } from '../bubbleLayout';
import { ColorSymbol } from '../ColorSymbol';
import { Round, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds, type OptionState } from '../useChoiceRounds';

interface WaterBubble {
  id: string;
  label: string;
  /** Left out when the bubble carries a word instead of a color. */
  colorKey?: string;
}

const nameOf = (key: string) => getColor(key).name.toLowerCase();

function listOf(keys: readonly string[]): string {
  const names = keys.map(nameOf);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

/** Hue Hunt: everything happens in the pond. Mo calls a color, and you pop the bubbles. */
export function ColorMatchBody({ difficulty, paused, correctSoFar, colorHelper, onAnswer }: GameBodyProps) {
  const prev = useRef<string | undefined>(undefined);
  const { round, roundKey, answer, stateOf, answered } = useChoiceRounds<ColorMatchPrompt>(
    () => {
      const r = generateColorMatchRound(difficulty, Math.random, prev.current, correctSoFar);
      prev.current = r.prompt.colorKey ?? r.correctId;
      return r;
    },
    onAnswer,
    paused,
    { bonus: (r) => hueBonus(r.prompt as ColorMatchPrompt), taps: (r) => hueTaps(r.prompt as ColorMatchPrompt) },
  );
  const { variant, colorKey, bubbles } = round.prompt;

  // "Pop them all" takes several taps, so this remembers the bubbles popped so far in this question.
  const [taps, setTaps] = useState<{ key: number; popped: string[]; slip?: string }>({ key: 0, popped: [] });
  const tapsRef = useRef(taps);
  const popped = taps.key === roundKey ? taps.popped : [];
  const slip = taps.key === roundKey ? taps.slip : undefined;

  const water: WaterBubble[] = bubbles
    ? bubbles.map((b) => ({ ...b, label: getColor(b.colorKey).name }))
    : round.options.map((o) => ({ id: o.id, label: o.label, colorKey: variant === 'swatch' ? undefined : o.id }));

  const tap = (bubble: WaterBubble) => {
    if (paused || answered) return;
    if (variant !== 'all') {
      playSound('pop');
      answer(bubble.id);
      return;
    }
    const now = tapsRef.current.key === roundKey ? tapsRef.current : { key: roundKey, popped: [] };
    if (now.slip || now.popped.includes(bubble.id)) return;
    const right = bubble.colorKey === colorKey;
    tapsRef.current = right ? { ...now, popped: [...now.popped, bubble.id] } : { ...now, slip: bubble.id };
    setTaps(tapsRef.current);
    if (!right) return answer(POPPED_WRONG);
    playSound('pop');
    if (tapsRef.current.popped.length === hueTaps(round.prompt)) answer(POPPED_ALL);
    else haptic('tap');
  };

  const lookOf = (bubble: WaterBubble): OptionState => {
    if (variant !== 'all') return stateOf(bubble.id);
    if (popped.includes(bubble.id)) return 'correct';
    if (slip === bubble.id) return answered ? 'wrong' : 'picked';
    if (!answered) return 'idle';
    return bubble.colorKey === colorKey ? 'reveal' : 'dimmed';
  };

  return (
    <Round>
      <Stage scene="pond" roundKey={roundKey} style={styles.pond}>
        <Order prompt={round.prompt} popped={popped.length} colorHelper={colorHelper} still={paused} />
        <Pond
          key={roundKey}
          seed={roundKey}
          bubbles={water}
          lookOf={lookOf}
          onTap={tap}
          disabled={paused || answered}
          still={paused}
          colorHelper={colorHelper}
        />
      </Stage>
    </Round>
  );
}

/** What Mo asks for, at the top of the pond. */
function Order({
  prompt,
  popped,
  colorHelper,
  still,
}: {
  prompt: ColorMatchPrompt;
  popped: number;
  colorHelper: boolean;
  still: boolean;
}) {
  const { short } = useCompactLayout();
  const { variant, colorKey, others = [] } = prompt;
  const color = colorKey ? getColor(colorKey) : null;
  const small = (text: string) => (
    <AppText variant="subheading" color="#E4ECFF">
      {text}
    </AppText>
  );
  const big = (text: string) => (
    <AppText
      color="#FFFFFF"
      style={{ fontFamily: fonts.black, fontSize: short ? 26 : 32, lineHeight: short ? 32 : 40 }}>
      {text}
    </AppText>
  );
  const symbol = colorHelper && color && variant !== 'swatch' ? <ColorSymbol symbol={color.symbol} size={24} /> : null;

  let ask;
  let spoken;
  if (variant === 'swatch') {
    spoken = `A fish swims by${colorHelper ? ` with a ${color!.symbol} on its side` : ''}. What color is it?`;
    ask = (
      <>
        <Fish colorKey={colorKey!} colorHelper={colorHelper} size={short ? 74 : 92} still={still} />
        {small('What color am I?')}
      </>
    );
  } else if (variant === 'name') {
    spoken = `Pop the ${nameOf(colorKey!)} bubble`;
    ask = (
      <>
        {small('Pop')}
        {symbol}
        {big(color!.name.toUpperCase())}
      </>
    );
  } else if (variant === 'all') {
    const wanted = hueTaps(prompt);
    spoken = `Pop every ${nameOf(colorKey!)} bubble. ${popped} of ${wanted} popped.`;
    ask = (
      <>
        {small('Pop every')}
        {symbol}
        {big(color!.name.toUpperCase())}
        <View style={styles.pips}>
          {Array.from({ length: wanted }, (_, i) => (
            <View key={i} style={[styles.pip, i < popped && styles.pipDone]} />
          ))}
        </View>
      </>
    );
  } else if (variant === 'avoid') {
    spoken = `Pop the bubble that is not ${listOf(others)}`;
    ask = (
      <>
        <View style={styles.not}>
          <AppText variant="subheading" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
            NOT
          </AppText>
        </View>
        <AppText variant="heading" color="#FFFFFF" style={{ fontFamily: fonts.black, flexShrink: 1 }}>
          {listOf(others)}
        </AppText>
      </>
    );
  } else {
    spoken = `Which color do ${nameOf(others[0])} and ${nameOf(others[1])} make?`;
    ask = (
      <>
        <Blob colorKey={others[0]} />
        {big('+')}
        <Blob colorKey={others[1]} />
        {small('make…?')}
      </>
    );
  }
  return (
    <View style={styles.order} accessible accessibilityLabel={spoken} accessibilityLiveRegion="polite">
      {ask}
    </View>
  );
}

/** A drop of paint, with its shape and name so it never relies on color alone. */
function Blob({ colorKey }: { colorKey: string }) {
  const c = getColor(colorKey);
  return (
    <View style={styles.blobWrap}>
      <View style={[styles.blob, { backgroundColor: c.hex }]}>
        <ColorSymbol symbol={c.symbol} size={18} />
      </View>
      <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
        {c.name}
      </AppText>
    </View>
  );
}

function Fish({
  colorKey,
  colorHelper,
  size,
  still,
}: {
  colorKey: string;
  colorHelper: boolean;
  size: number;
  still: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const swim = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion || still) return;
    swim.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(swim);
  }, [reduceMotion, still, swim]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: swim.get() * 8 - 4 }, { rotate: `${swim.get() * 6 - 3}deg` }],
  }));
  const c = getColor(colorKey);
  return (
    <Animated.View style={style}>
      <Svg width={size} height={size * 0.6} viewBox="0 0 100 60">
        <Path d="M66 30 L94 10 Q88 30 94 50 Z" fill={c.hex} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2.5} />
        <Path d="M34 12 Q46 -2 58 13 Z" fill={c.hex} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2.5} />
        <Ellipse cx={40} cy={31} rx={34} ry={21} fill={c.hex} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2.5} />
        <Ellipse cx={36} cy={22} rx={18} ry={6} fill="#FFFFFF" opacity={0.28} />
        <Circle cx={20} cy={27} r={6} fill="#FFFFFF" />
        <Circle cx={18.5} cy={27.5} r={3} fill={colors.text} />
        <Path d="M12 38 Q18 43 24 38" stroke={colors.text} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </Svg>
      {colorHelper ? (
        <View style={[StyleSheet.absoluteFill, styles.fishSymbol]}>
          <ColorSymbol symbol={c.symbol} size={size * 0.24} />
        </View>
      ) : null}
    </Animated.View>
  );
}

function Pond({
  seed,
  bubbles,
  lookOf,
  onTap,
  disabled,
  still,
  colorHelper,
}: {
  seed: number;
  bubbles: WaterBubble[];
  lookOf: (b: WaterBubble) => OptionState;
  onTap: (b: WaterBubble) => void;
  disabled: boolean;
  still: boolean;
  colorHelper: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [places] = useState(() => {
    const rng = createRng(seed * 97 + 13);
    return bubbles.map((): [number, number] => [rng(), rng()]);
  });
  const { size, spots } = bubbleLayout(bubbles.length, box.width, box.height, (i) => places[i]);

  // One clock moves every bubble, each a little out of step with the others.
  const drift = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion || still) return;
    drift.set(0);
    drift.set(withRepeat(withTiming(1, { duration: 5200, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(drift);
  }, [reduceMotion, still, drift]);

  return (
    <View
      style={styles.water}
      onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {size > 0
        ? bubbles.map((b, i) => (
            <Bubble
              key={b.id}
              bubble={b}
              index={i}
              spot={spots[i]}
              size={size}
              look={lookOf(b)}
              drift={drift}
              onPress={() => onTap(b)}
              disabled={disabled}
              colorHelper={colorHelper}
            />
          ))
        : null}
    </View>
  );
}

function Bubble({
  bubble,
  index,
  spot,
  size,
  look,
  drift,
  onPress,
  disabled,
  colorHelper,
}: {
  bubble: WaterBubble;
  index: number;
  spot: BubbleSpot;
  size: number;
  look: OptionState;
  drift: SharedValue<number>;
  onPress: () => void;
  disabled: boolean;
  colorHelper: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const color = bubble.colorKey ? getColor(bubble.colorKey) : null;
  const scale = useSharedValue(reduceMotion ? 1 : 0.3);
  const shake = useSharedValue(0);
  const skin = useSharedValue(1);

  // Bubbles rise into place one after another.
  useEffect(() => {
    if (!reduceMotion) scale.set(withDelay(index * 28, withSpring(1, { damping: 11, stiffness: 210 })));
  }, [reduceMotion, index, scale]);

  useEffect(() => {
    if (look === 'correct') {
      // The skin bursts and only the tick stays behind.
      skin.set(reduceMotion ? 0 : withTiming(0, { duration: 170 }));
      if (!reduceMotion) scale.set(withTiming(1.35, { duration: 170, easing: Easing.out(Easing.quad) }));
    } else if (reduceMotion) {
      return;
    } else if (look === 'wrong') {
      shake.set(withSequence(withRepeat(withTiming(1, { duration: 60 }), 5, true), withTiming(0, { duration: 60 })));
    } else if (look === 'reveal') {
      scale.set(withDelay(140, withSequence(withTiming(1.12, { duration: 140 }), withSpring(1, { damping: 8 }))));
    }
  }, [look, reduceMotion, scale, skin, shake]);

  const phase = (index * 0.37) % 1;
  const place = useAnimatedStyle(() => {
    const t = (drift.get() + phase) * Math.PI * 2;
    return {
      transform: [
        { translateX: Math.cos(t) * 3 + shake.get() * 6 },
        { translateY: Math.sin(t) * 5 },
        { scale: scale.get() },
      ],
    };
  });
  const burst = useAnimatedStyle(() => ({ opacity: skin.get() }));
  const done = look === 'correct' || look === 'reveal' || look === 'wrong';
  const Mark = look === 'wrong' ? X : Check;
  const word = Math.min(20, Math.floor(size / (Math.max(5, bubble.label.length) * 0.64)));

  return (
    <Animated.View style={[styles.bubble, { left: spot.x, top: spot.y, width: size, height: size }, place]}>
      <SparkBurst trigger={look === 'correct' ? 1 : 0} size={size * 1.5} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${bubble.label} bubble${STATE_LABEL[look]}`}
        accessibilityState={{ disabled: disabled || look !== 'idle' }}
        disabled={disabled || look !== 'idle'}
        onPress={onPress}
        hitSlop={4}
        style={({ pressed }) => [
          styles.press,
          { opacity: look === 'dimmed' ? 0.35 : 1, transform: [{ scale: pressed ? 0.93 : 1 }] },
        ]}>
        <Animated.View style={[StyleSheet.absoluteFill, burst]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <Circle
              cx={50}
              cy={50}
              r={46}
              fill={color?.hex ?? '#FFFFFF'}
              fillOpacity={color ? 0.96 : 0.16}
              stroke="#FFFFFF"
              strokeOpacity={look === 'reveal' || look === 'picked' ? 1 : 0.55}
              strokeWidth={look === 'reveal' || look === 'picked' ? 7 : 3}
            />
            <Path
              d="M20 40 Q26 20 46 16"
              stroke="#FFFFFF"
              strokeOpacity={0.75}
              strokeWidth={7}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={72} cy={74} r={5} fill="#FFFFFF" opacity={0.4} />
          </Svg>
          <View style={[StyleSheet.absoluteFill, styles.middle]}>
            {color ? (
              colorHelper && !done ? (
                <ColorSymbol symbol={color.symbol} size={size * 0.4} />
              ) : null
            ) : (
              <AppText
                color="#FFFFFF"
                numberOfLines={1}
                style={{ fontFamily: fonts.black, fontSize: word, lineHeight: Math.round(word * 1.3) }}>
                {bubble.label}
              </AppText>
            )}
          </View>
        </Animated.View>
        {done ? (
          <View
            style={[
              styles.mark,
              // On a word, the mark sits on the edge so the word stays readable.
              !color && look !== 'correct' && styles.markOnEdge,
              { backgroundColor: look === 'wrong' ? colors.gentle : colors.success },
            ]}>
            <Mark size={18} color="#FFFFFF" strokeWidth={3.6} />
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pond: { maxHeight: 640 },
  order: {
    alignSelf: 'stretch',
    minHeight: 56,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 10,
  },
  pips: { flexDirection: 'row', gap: 5 },
  pip: { width: 13, height: 13, borderRadius: 7, borderWidth: 2.5, borderColor: '#FFFFFF' },
  pipDone: { backgroundColor: palette.sunshine.base, borderColor: palette.sunshine.base },
  not: { backgroundColor: palette.coral.deep, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 2 },
  blobWrap: { alignItems: 'center' },
  blob: {
    width: 38,
    height: 34,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fishSymbol: { alignItems: 'center', justifyContent: 'center', paddingRight: '14%' },
  water: { flexGrow: 1, alignSelf: 'stretch', minHeight: 170 },
  bubble: { position: 'absolute' },
  press: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  mark: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  markOnEdge: { position: 'absolute', right: -2, top: -2 },
});
