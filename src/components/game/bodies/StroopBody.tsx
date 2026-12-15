import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { getColor } from '@/games/colors';
import { INK_LEVEL_NAMES, MAX_INK_LEVEL, generateStroopRound, type StroopPrompt } from '@/games/logic/stroop';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { ColorSymbol } from '../ColorSymbol';
import { OptionGrid, Stage } from '../Layout';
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

export function StroopBody({ difficulty, paused, correctSoFar, colorHelper, onAnswer }: GameBodyProps) {
  const { short } = useCompactLayout();
  const { round, roundKey, answer, stateOf } = useChoiceRounds(
    () => generateStroopRound(difficulty, Math.random, correctSoFar),
    onAnswer,
    paused,
  );
  const p = round.prompt;
  const look = ASK_LOOK[p.ask];
  const double = !!(p.other && p.target);
  const top = double && p.target === 'bottom' ? p.other! : p;
  const bottom = double ? (p.target === 'bottom' ? p : p.other!) : null;

  return (
    <View style={{ gap: short ? spacing.sm : spacing.md }}>
      <View accessibilityLiveRegion="polite" style={[styles.ask, { backgroundColor: look.hue.soft }]}>
        <AppText variant="subheading" color={look.hue.deep} style={{ fontFamily: fonts.black }} numberOfLines={1}>
          {question(p)}
        </AppText>
      </View>
      <Stage roundKey={roundKey}>
        <View accessible accessibilityLabel={describe(p)} style={styles.words}>
          {double ? (
            <>
              <InkWord {...top} size={42} colorHelper={colorHelper} dim={p.target !== 'top'} />
              <InkWord {...bottom!} size={42} colorHelper={colorHelper} dim={p.target !== 'bottom'} />
            </>
          ) : p.paintKey ? (
            <PaintSplash paintKey={p.paintKey} colorHelper={colorHelper}>
              <InkWord {...p} size={50} colorHelper={colorHelper} onPaint />
            </PaintSplash>
          ) : (
            <InkWord {...p} size={56} colorHelper={colorHelper} />
          )}
        </View>
      </Stage>
      {/* Five answers sit in three columns, so the grid stays two rows tall. */}
      <OptionGrid columns={round.options.length > 4 ? 3 : 2}>
        {round.options.map((o) => (
          <AnswerButton
            key={`${p.wordKey}${p.inkKey}${p.paintKey ?? ''}${p.other?.wordKey ?? ''}-${o.id}`}
            option={o}
            state={stateOf(o.id)}
            onPress={() => answer(o.id)}
            showDot
            // Sneaky dots stay off with color helper symbols, so the symbols never lie.
            dotColorKey={colorHelper ? undefined : p.sneakyDots?.[o.id]}
            colorHelper={colorHelper}
            disabled={paused}
          />
        ))}
      </OptionGrid>
      <InkMeter key={p.level} level={p.level} />
    </View>
  );
}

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
  words: { alignItems: 'center', gap: 2, alignSelf: 'stretch' },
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
