import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { createRng, randInt } from '@/games/rng';
import { useReduceMotion } from '@/hooks/useMotion';
import { palette } from '@/theme/tokens';

const COLORS = [
  palette.lavender.base,
  palette.sky.base,
  palette.mint.base,
  palette.sunshine.base,
  palette.coral.base,
  palette.peach.base,
];

interface Piece {
  left: number;
  size: number;
  color: string;
  round: boolean;
  delay: number;
  duration: number;
  sway: number;
  spin: number;
}

/** Same layout every time for a given seed, so rendering stays pure. */
function makePieces(seed: number, count: number): Piece[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, (_, i) => ({
    left: rng() * 100,
    size: randInt(rng, 7, 12),
    color: COLORS[i % COLORS.length],
    round: rng() < 0.35,
    delay: randInt(rng, 0, 450),
    duration: randInt(rng, 1700, 2600),
    sway: randInt(rng, 12, 36) * (rng() < 0.5 ? -1 : 1),
    spin: randInt(rng, 180, 720) * (rng() < 0.5 ? -1 : 1),
  }));
}

/**
 * A one-off burst of confetti for big moments (new best, level up). It never
 * blocks touches, plays once, and is skipped entirely when reduce motion is on.
 */
export function Confetti({ seed = 7, count = 28 }: { seed?: number; count?: number }) {
  const reduceMotion = useReduceMotion();
  const { height } = useWindowDimensions();
  if (reduceMotion) return null;
  const pieces = makePieces(seed, count);
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {pieces.map((p, i) => (
        <ConfettiPiece key={i} piece={p} fall={height + 40} />
      ))}
    </View>
  );
}

function ConfettiPiece({ piece, fall }: { piece: Piece; fall: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(piece.delay, withTiming(1, { duration: piece.duration, easing: Easing.in(Easing.quad) }));
  }, [t, piece.delay, piece.duration]);

  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : t.value > 0.85 ? (1 - t.value) / 0.15 : 1,
    transform: [
      { translateY: -30 + t.value * fall },
      { translateX: Math.sin(t.value * Math.PI * 3) * piece.sway },
      { rotate: `${t.value * piece.spin}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          left: `${piece.left}%`,
          width: piece.size,
          height: piece.round ? piece.size : piece.size * 0.5,
          borderRadius: piece.round ? piece.size / 2 : 2,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0 },
});
