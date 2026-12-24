import { useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { getColor } from '@/games/colors';
import { INK_LEVEL_NAMES, MAX_INK_LEVEL, generateStroopRound, type StroopPrompt } from '@/games/logic/stroop';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { ColorSymbol } from '../ColorSymbol';
import { Round, Stage } from '../Layout';
import { PaintPot } from '../PaintPot';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

const ASK_LOOK = {
  ink: { hue: palette.lavender, word: 'INK' },
  word: { hue: palette.peach, word: 'WORD' },
  paint: { hue: palette.mint, word: 'PAINT' },
} as const;

function question(p: StroopPrompt): string {
  if (p.target) {
    const which = p.target.toUpperCase();
    return p.ask === 'word' ? `${which} word: what does it SAY?` : `${which} word: what color INK?`;
  }
  if (p.ask === 'paint') return 'What color is the PAINT?';
  return p.ask === 'word' ? 'What does the WORD say?' : 'What color is the INK?';
}

function describe(p: StroopPrompt): string {
  const one = (wordKey: string, inkKey: string) =>
    `the word ${getColor(wordKey).name}, written in ${getColor(inkKey).name.toLowerCase()} ink`;
  if (p.other && p.target) {
    const top = p.target === 'top' ? p : p.other;
    const bottom = p.target === 'top' ? p.other : p;
    return `Top: ${one(top.wordKey, top.inkKey)}. Bottom: ${one(bottom.wordKey, bottom.inkKey)}.`;
  }
  const base = one(p.wordKey, p.inkKey);
  return p.paintKey ? `${base}, on a ${getColor(p.paintKey).name.toLowerCase()} paint splash` : base;
}

/** Lets the word land in the pot before the next question slides in. */
const DROP_MS = 200;

/**
 * Ink Trick: drag the word into the paint pot that answers the question, or just tap the pot.
 * Either way the word ends up in the pot.
 */
export function StroopBody({ difficulty, paused, correctSoFar, colorHelper, onAnswer }: GameBodyProps) {
  const { short } = useCompactLayout();
  const reduceMotion = useReduceMotion();
  const { round, roundKey, answer, stateOf, picked, answered, wasCorrect } = useChoiceRounds(
    () => generateStroopRound(difficulty, Math.random, correctSoFar),
    onAnswer,
    paused,
  );
  const p = round.prompt;
  const { options } = round;
  const look = ASK_LOOK[p.ask];
  const double = !!(p.other && p.target);
  const top = double && p.target === 'bottom' ? p.other! : p;
  const bottom = double ? (p.target === 'bottom' ? p : p.other!) : null;

  // Where the scene and the row of pots are, so the word knows which pot it hangs over.
  const [stage, setStage] = useState<Box>(NO_BOX);
  const [row, setRow] = useState<Box>(NO_BOX);
  const home = { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 };
  const count = options.length;
  const tall = stage.height >= 240;
  // The longest word, ORANGE, is 4.8 times as wide as its letters are big, and it has to fit on the narrowest phone.
  // All words get the same size, so the size never gives anything away.
  const fit = (most: number, around = 0) =>
    stage.width
      ? Math.min(most, Math.floor((stage.width - 78 - around - (colorHelper ? 12 : 0)) / (colorHelper ? 5.35 : 4.85)))
      : most;

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const gone = useSharedValue(0);
  const over = useSharedValue(-1);
  // Over a pot the word gets small and floats above the finger, so the pots stay in view.
  const near = useSharedValue(0);
  const [holding, setHolding] = useState(false);

  // A new question starts back in the middle of the scene, before anyone sees it.
  useLayoutEffect(() => {
    x.set(0);
    y.set(0);
    gone.set(0);
    over.set(-1);
  }, [roundKey, x, y, gone, over]);

  // The word drops into the chosen pot; after a miss it hops back out.
  const pickedIndex = options.findIndex((o) => o.id === picked);
  const missed = answered && !wasCorrect;
  const potX = row.x + (row.width / count) * (pickedIndex + 0.5) - home.x;
  const potY = row.y + 14 - home.y;
  useEffect(() => {
    if (pickedIndex < 0) return;
    if (reduceMotion) {
      // No flying: the word simply goes back to its place, so the pots stay readable.
      x.set(0);
      y.set(0);
      return;
    }
    if (missed) {
      const there = { duration: DROP_MS };
      const back = { damping: 13, stiffness: 170 };
      x.set(withSequence(withTiming(potX, there), withSpring(0, back)));
      y.set(withSequence(withTiming(potY, there), withSpring(0, back)));
      gone.set(withSequence(withTiming(1, there), withTiming(0, { duration: 160 })));
      return;
    }
    x.set(withTiming(potX, { duration: DROP_MS }));
    y.set(withTiming(potY, { duration: DROP_MS, easing: Easing.in(Easing.quad) }));
    gone.set(withTiming(1, { duration: DROP_MS }));
  }, [pickedIndex, missed, reduceMotion, potX, potY, x, y, gone]);

  const choose = (index: number) => {
    playSound('splash');
    answer(options[index].id);
  };

  const potUnder = (dx: number, dy: number) => {
    'worklet';
    const px = home.x + dx - row.x;
    const py = home.y + dy;
    if (py < row.y - 34 || px < 0 || px > row.width) return -1;
    return Math.min(count - 1, Math.floor((px / row.width) * count));
  };
  const drag = usePanGesture({
    enabled: !paused && picked === null,
    minDistance: 6,
    onActivate: () => {
      'worklet';
      held.set(withSpring(1));
      scheduleOnRN(setHolding, true);
    },
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
      y.set(e.translationY);
      const pot = potUnder(e.translationX, e.translationY);
      if (pot >= 0 !== over.get() >= 0) near.set(withTiming(pot >= 0 ? 1 : 0, { duration: 130 }));
      over.set(pot);
    },
    onDeactivate: () => {
      'worklet';
      const index = over.get();
      over.set(-1);
      near.set(withTiming(0, { duration: DROP_MS }));
      held.set(withTiming(0, { duration: 120 }));
      scheduleOnRN(setHolding, false);
      if (index >= 0) {
        scheduleOnRN(choose, index);
      } else {
        x.set(withSpring(0, { damping: 14, stiffness: 200 }));
        y.set(withSpring(0, { damping: 14, stiffness: 200 }));
      }
    },
  });
  const card = useAnimatedStyle(() => ({
    opacity: 1 - gone.get(),
    transform: [
      { translateX: x.get() },
      { translateY: y.get() - near.get() * 58 },
      { scale: (1 + held.get() * 0.06) * (1 - gone.get() * 0.65) * (1 - near.get() * 0.45) },
    ],
  }));

  return (
    <GestureHandlerRootView style={styles.root}>
      <Round>
        <View accessibilityLiveRegion="polite" style={[styles.ask, { backgroundColor: look.hue.soft }]}>
          <AppText variant="subheading" color={look.hue.deep} style={{ fontFamily: fonts.black }} numberOfLines={1}>
            {question(p)}
          </AppText>
        </View>
        <Stage
          scene="studio"
          roundKey={roundKey}
          style={{ zIndex: holding || picked !== null ? 2 : 0 }}
          onLayout={(e) => setStage(e.nativeEvent.layout)}>
          <GestureDetector gesture={drag}>
            <Animated.View style={[styles.card, card]} accessible accessibilityLabel={describe(p)}>
              {double ? (
                <>
                  <InkWord {...top} size={fit(tall ? 50 : 34)} colorHelper={colorHelper} dim={p.target !== 'top'} />
                  <InkWord
                    {...bottom!}
                    size={fit(tall ? 50 : 34)}
                    colorHelper={colorHelper}
                    dim={p.target !== 'bottom'}
                  />
                </>
              ) : p.paintKey ? (
                <PaintSplash paintKey={p.paintKey} colorHelper={colorHelper}>
                  <InkWord {...p} size={fit(tall ? 58 : 42, 44)} colorHelper={colorHelper} onPaint />
                </PaintSplash>
              ) : (
                <InkWord {...p} size={fit(tall ? 66 : 46)} colorHelper={colorHelper} />
              )}
            </Animated.View>
          </GestureDetector>
        </Stage>
        <View style={styles.pots} onLayout={(e) => setRow(e.nativeEvent.layout)}>
          {options.map((o, i) => (
            <PaintPot
              key={`${roundKey}-${o.id}`}
              option={o}
              // The lying paint stays honest with color helper symbols, so the symbols never lie.
              paintKey={(colorHelper ? undefined : p.sneakyDots?.[o.id]) ?? o.id}
              state={stateOf(o.id)}
              index={i}
              over={over}
              onPress={() => choose(i)}
              disabled={paused}
              colorHelper={colorHelper}
              short={short}
            />
          ))}
        </View>
        {roundKey === 0 ? (
          <AppText variant="caption" center color={colors.textMuted}>
            Drag the word into a pot, or just tap the pot.
          </AppText>
        ) : (
          <InkMeter key={p.level} level={p.level} />
        )}
      </Round>
    </GestureHandlerRootView>
  );
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
const NO_BOX: Box = { x: 0, y: 0, width: 0, height: 0 };

function InkWord({
  wordKey,
  inkKey,
  size,
  colorHelper,
  onPaint,
  dim,
}: {
  wordKey: string;
  inkKey: string;
  size: number;
  colorHelper?: boolean;
  onPaint?: boolean;
  /** The word the question is NOT about, slightly faded so the two stay distinct. */
  dim?: boolean;
}) {
  const ink = getColor(inkKey);
  return (
    <View style={[styles.wordRow, dim && { opacity: 0.85 }]}>
      {colorHelper ? <ColorSymbol symbol={ink.symbol} size={size * 0.5} color={ink.hex} /> : null}
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          { fontFamily: fonts.black, fontSize: size, lineHeight: size * 1.18, color: ink.hex, letterSpacing: 1 },
          // A dark halo keeps the word readable on top of the paint.
          onPaint && styles.halo,
        ]}>
        {getColor(wordKey).name.toUpperCase()}
      </AppText>
    </View>
  );
}

/** A blobby splash of paint with a couple of drips, behind the word. */
function PaintSplash({
  paintKey,
  colorHelper,
  children,
}: {
  paintKey: string;
  colorHelper?: boolean;
  children: React.ReactNode;
}) {
  const paint = getColor(paintKey);
  return (
    <View style={[styles.splash, { backgroundColor: paint.hex }]}>
      <View style={[styles.drip, { backgroundColor: paint.hex, left: '18%' }]} />
      <View style={[styles.drip, styles.dripSmall, { backgroundColor: paint.hex, right: '22%' }]} />
      {colorHelper ? (
        <View style={styles.paintSymbol}>
          <ColorSymbol symbol={paint.symbol} size={16} color={colors.stage} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** "Ink 4 · Paint splash" with six drops filling up. Pops when a new twist arrives. */
function InkMeter({ level }: { level: number }) {
  const reduceMotion = useReduceMotion();
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || level === 1) return;
    pop.value = withSequence(withTiming(1.25, { duration: 140 }), withSpring(1, { damping: 6, stiffness: 240 }));
  }, [level, reduceMotion, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View
      style={[styles.meter, style]}
      accessible
      accessibilityLabel={`Ink level ${level} of ${MAX_INK_LEVEL}: ${INK_LEVEL_NAMES[level - 1]}`}>
      <AppText variant="caption" color={palette.grape.deep} style={{ fontFamily: fonts.black }}>
        {`Ink ${level}`}
      </AppText>
      <View style={styles.drops}>
        {Array.from({ length: MAX_INK_LEVEL }, (_, i) => (
          <View key={i} style={[styles.drop, i < level ? styles.dropOn : null]} />
        ))}
      </View>
      <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.heavy }}>
        {INK_LEVEL_NAMES[level - 1]}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ask: {
    alignSelf: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  root: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' },
  pots: { flexDirection: 'row', gap: spacing.xs },
  card: {
    alignItems: 'center',
    gap: 2,
    maxWidth: '100%',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: '#242143',
  },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: '100%' },
  halo: { textShadowColor: 'rgba(30,30,50,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 },
  splash: {
    paddingHorizontal: 22,
    paddingVertical: 6,
    borderTopLeftRadius: 46,
    borderTopRightRadius: 22,
    borderBottomRightRadius: 50,
    borderBottomLeftRadius: 26,
    transform: [{ rotate: '-3deg' }],
    alignItems: 'center',
    maxWidth: '100%',
  },
  drip: { position: 'absolute', bottom: -10, width: 14, height: 20, borderRadius: 7 },
  dripSmall: { width: 10, height: 13, bottom: -7 },
  paintSymbol: { position: 'absolute', top: 4, right: 8 },
  meter: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.grape.soft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  drops: { flexDirection: 'row', gap: 3 },
  drop: {
    width: 8,
    height: 10,
    borderRadius: 5,
    borderTopLeftRadius: 1,
    transform: [{ rotate: '45deg' }],
    backgroundColor: colors.border,
  },
  dropOn: { backgroundColor: palette.grape.base },
});
