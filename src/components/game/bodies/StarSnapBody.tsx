import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import {
  MAX_SKY_LEVEL,
  SKY_LEVEL_MESSAGES,
  checkTap,
  generateStarRound,
  patternBonus,
  type StarRound,
} from '@/games/logic/starPattern';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { Prompt } from '../Layout';
import type { GameBodyProps } from '../types';

function gridRows(columns: number): number[][] {
  return Array.from({ length: columns }, (_, r) => Array.from({ length: columns }, (_, c) => r * columns + c));
}

type Phase = 'idle' | 'ready' | 'show' | 'recall' | 'done';

interface StarState {
  phase: Phase;
  round: StarRound | null;
  /** Ordered rounds: which star is showing, and whether we're in the short gap after it. */
  step: number;
  blank: boolean;
  /** Stars tapped so far this round, in tap order. */
  found: number[];
  /** The tile tapped by mistake, when the round ended on a miss. */
  miss: number | null;
  /** Set on the first round of a new sky level. */
  levelUp: string | null;
}

const IDLE: StarState = { phase: 'idle', round: null, step: 0, blank: false, found: [], miss: null, levelUp: null };

/**
 * Star Snap: stars light up, then hide — tap every tile where one was.
 * Sky levels add bigger skies, more stars, decoy clouds, ordered stars and drifting fog.
 */
export function StarSnapBody({ difficulty, paused, correctSoFar, onAnswer }: GameBodyProps) {
  const reduceMotion = useReduceMotion();
  const { short } = useCompactLayout();
  const [state, setState] = useState<StarState>(IDLE);
  const stateRef = useRef(state);
  const onAnswerRef = useRef(onAnswer);
  const progressRef = useRef(correctSoFar);
  const lastLevel = useRef(0);
  useEffect(() => {
    onAnswerRef.current = onAnswer;
    progressRef.current = correctSoFar;
  });

  const update = (next: StarState) => {
    stateRef.current = next;
    setState(next);
  };

  // One timer drives the round: get ready → show the pattern → recall → result → next round.
  // Pausing stops it; the current step simply starts again on resume.
  useEffect(() => {
    if (paused) return;
    const s = state;
    const startRound = () => {
      const round = generateStarRound(difficulty, progressRef.current, Math.random);
      const levelUp = lastLevel.current > 0 && round.level > lastLevel.current ? SKY_LEVEL_MESSAGES[round.level] : null;
      lastLevel.current = round.level;
      update({ ...IDLE, phase: 'ready', round, levelUp: levelUp ?? null });
    };
    let ms = 0;
    let run: () => void;
    switch (s.phase) {
      case 'idle':
        ms = 350;
        run = startRound;
        break;
      case 'ready':
        ms = s.levelUp ? 1600 : 650;
        run = () => update({ ...stateRef.current, phase: 'show', step: 0, blank: false });
        break;
      case 'show': {
        const round = s.round!;
        if (!round.ordered) {
          ms = round.showMs;
          run = () => update({ ...stateRef.current, phase: 'recall' });
        } else if (s.blank) {
          ms = 160;
          run = () => update({ ...stateRef.current, step: stateRef.current.step + 1, blank: false });
        } else {
          ms = round.stepMs;
          run = () =>
            update(
              s.step + 1 >= round.stars.length
                ? { ...stateRef.current, phase: 'recall' }
                : { ...stateRef.current, blank: true },
            );
        }
        break;
      }
      case 'done':
        ms = s.miss !== null ? 1500 : 700;
        run = startRound;
        break;
      default:
        return; // recall waits for taps
    }
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  }, [state, paused, difficulty]);

  const tap = (cell: number) => {
    const s = stateRef.current;
    if (paused || s.phase !== 'recall' || !s.round) return;
    const result = checkTap(s.round, s.found, cell);
    if (result === 'again') return;
    if (result === 'miss') {
      update({ ...s, phase: 'done', miss: cell });
      onAnswerRef.current(false);
      return;
    }
    const found = [...s.found, cell];
    if (result === 'complete') {
      update({ ...s, found, phase: 'done', miss: null });
      onAnswerRef.current(true, { sequenceLength: s.round.stars.length, bonus: patternBonus(s.round) });
    } else {
      haptic('tap');
      update({ ...s, found });
    }
  };

  const phase: Phase = paused ? 'idle' : state.phase;
  const round = state.round;
  const columns = round?.columns ?? 3;
  const level = round?.level ?? 1;
  const total = round?.stars.length ?? 0;
  const art = columns === 5 ? 34 : columns === 4 ? 46 : 64;
  const gap = columns === 5 ? spacing.xs : spacing.sm;

  let message = 'Get ready…';
  if (paused) message = 'Paused';
  else if (phase === 'ready') message = state.levelUp ?? (round?.ordered ? 'Watch the order…' : 'Watch the stars…');
  else if (phase === 'show')
    message = round?.ordered
      ? 'Watch the order!'
      : round && round.clouds.length > 0
        ? 'Remember the stars, not the clouds!'
        : 'Remember where the stars are!';
  else if (phase === 'recall')
    message = round?.ordered
      ? `Tap them in order: ${state.found.length}/${total}`
      : `Tap the stars: ${state.found.length}/${total}`;
  else if (phase === 'done')
    message =
      state.miss !== null ? 'So close! Here’s where they were.' : total >= 6 ? 'Superstar memory!' : 'All found!';

  return (
    <View style={{ gap: short ? spacing.sm : spacing.lg }}>
      <Prompt>{message}</Prompt>
      <View style={[styles.grid, { gap }]}>
        {gridRows(columns).map((row) => (
          <View key={`${columns}-${row[0]}`} style={[styles.row, { gap }]}>
            {row.map((cell) => {
              const isStar = !!round?.stars.includes(cell);
              const showStar =
                phase === 'show' && isStar && (!round!.ordered || (!state.blank && round!.stars[state.step] === cell));
              const showCloud = phase === 'show' && !!round?.clouds.includes(cell);
              const found = (phase === 'recall' || phase === 'done') && state.found.includes(cell);
              const solved = phase === 'done' && state.miss === null && isStar;
              const ghost = phase === 'done' && state.miss !== null && isStar && !found;
              const wrong = phase === 'done' && state.miss === cell;
              const order = round?.ordered && (found || solved) ? round.stars.indexOf(cell) + 1 : null;
              return (
                <Pressable
                  key={cell}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showStar
                      ? 'Star'
                      : showCloud
                        ? 'Sleepy cloud'
                        : found || solved
                          ? 'Found star'
                          : ghost
                            ? 'Missed star'
                            : wrong
                              ? 'Not a star'
                              : `Tile row ${Math.floor(cell / columns) + 1}, column ${(cell % columns) + 1}`
                  }
                  disabled={phase !== 'recall'}
                  onPress={() => tap(cell)}
                  style={[
                    styles.cell,
                    columns === 4 && styles.cellSmall,
                    columns === 5 && styles.cellTiny,
                    showStar && { backgroundColor: palette.sunshine.soft, borderColor: palette.sunshine.base },
                    showCloud && { backgroundColor: '#E7E9F5', borderColor: '#B9BED8' },
                    (found || solved) && { backgroundColor: palette.mint.soft, borderColor: palette.mint.base },
                    ghost && { borderColor: palette.sunshine.base },
                    wrong && { backgroundColor: palette.coral.soft, borderColor: palette.coral.base },
                  ]}>
                  {showStar || showCloud ? (
                    <Animated.View key={`${state.step}`} entering={reduceMotion ? undefined : ZoomIn.duration(140)}>
                      {showCloud ? <Cloud size={art} /> : <Star size={art} />}
                    </Animated.View>
                  ) : found || solved ? (
                    <Caught size={art} order={order} />
                  ) : ghost ? (
                    <View style={{ opacity: 0.5 }}>
                      <Star size={art * 0.8} />
                    </View>
                  ) : wrong ? (
                    <Oops size={art} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
        {round && round.fog > 0 && phase === 'show' && !reduceMotion ? <Fog thick={round.fog === 2} /> : null}
      </View>
      <View style={styles.footer}>
        <SkyMeter level={level} />
        <AppText variant="caption" color={colors.textMuted} style={{ flexShrink: 1 }} numberOfLines={2}>
          {round?.ordered ? 'Tap in the same order they lit up.' : 'Tap every tile where a star was.'}
        </AppText>
      </View>
    </View>
  );
}

/** A soft "x" where a wrong tile was tapped, so the mistake never relies on color alone. */
function Oops({ size }: { size: number }) {
  return (
    <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 48 48">
      <Path d="M14 14 L34 34 M34 14 L14 34" stroke={palette.coral.deep} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}

/** "Sky 3" with little stars filling up as the sky level climbs. */
function SkyMeter({ level }: { level: number }) {
  return (
    <View style={styles.meter} accessible accessibilityLabel={`Sky level ${level} of ${MAX_SKY_LEVEL}`}>
      <AppText variant="caption" color={palette.sky.deep} style={{ fontFamily: fonts.black }}>
        {`Sky ${level}`}
      </AppText>
      {Array.from({ length: MAX_SKY_LEVEL }, (_, i) => (
        <Svg key={i} width={9} height={9} viewBox="0 0 48 48">
          <Path
            d={STAR_PATH}
            fill={i < level ? palette.sunshine.base : 'transparent'}
            stroke={i < level ? palette.peach.deep : colors.border}
            strokeWidth={4}
            strokeLinejoin="round"
          />
        </Svg>
      ))}
    </View>
  );
}

/** Puffy fog that drifts across the board on high sky levels. It never blocks taps. */
function Fog({ thick }: { thick: boolean }) {
  const puffs = thick
    ? [
        { top: '8%', duration: 5200, delay: 0, scale: 1.3 },
        { top: '42%', duration: 6400, delay: 1400, scale: 1.6 },
        { top: '70%', duration: 4800, delay: 2600, scale: 1.2 },
      ]
    : [
        { top: '20%', duration: 6600, delay: 0, scale: 1.3 },
        { top: '62%', duration: 7400, delay: 2400, scale: 1.4 },
      ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fogClip]}>
      {puffs.map((p, i) => (
        <FogPuff key={i} {...p} opacity={thick ? 0.7 : 0.55} />
      ))}
    </View>
  );
}

function FogPuff({
  top,
  duration,
  delay,
  scale,
  opacity,
}: {
  top: string;
  duration: number;
  delay: number;
  scale: number;
  opacity: number;
}) {
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(x);
  }, [delay, duration, x]);
  const style = useAnimatedStyle(() => ({
    // Glide from off the left edge to off the right edge.
    left: `${-45 + x.value * 145}%`,
  }));
  return (
    <Animated.View style={[styles.puff, { top: top as `${number}%`, opacity, transform: [{ scale }] }, style]}>
      <Svg width={150} height={80} viewBox="0 0 150 80">
        {/* Overlapping round puffs, so the fog has soft, cloudy edges all round. */}
        <Ellipse cx={75} cy={50} rx={58} ry={20} fill="#FFFFFF" />
        <Circle cx={48} cy={40} r={22} fill="#FFFFFF" />
        <Circle cx={80} cy={30} r={27} fill="#FFFFFF" />
        <Circle cx={110} cy={42} r={19} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

/** A found star: a soft star with a tick — or, in ordered rounds, its number in the order. */
function Caught({ size, order }: { size: number; order: number | null }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size * 0.7} height={size * 0.7} viewBox="0 0 48 48">
        <Path d={STAR_PATH} fill={palette.mint.base} opacity={0.35} />
        {order === null ? (
          <Path
            d="M15 25 L21 31 L33 18"
            stroke={palette.mint.deep}
            strokeWidth={4.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </Svg>
      {order !== null ? (
        <AppText variant="label" color={palette.mint.deep} style={[StyleSheet.absoluteFill, styles.order]}>
          {order}
        </AppText>
      ) : null}
    </View>
  );
}

const STAR_PATH = 'M24 4 L29.5 16.5 L43 17.8 L32.8 26.8 L35.8 40 L24 33 L12.2 40 L15.2 26.8 L5 17.8 L18.5 16.5 Z';

function Star({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        d={STAR_PATH}
        fill={palette.sunshine.base}
        stroke={palette.peach.deep}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Circle cx={20} cy={24} r={2} fill={colors.text} />
      <Circle cx={28} cy={24} r={2} fill={colors.text} />
      <Path d="M21 29 Q24 32 27 29" stroke={colors.text} strokeWidth={2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function Cloud({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        d="M14 36 C7 36 5 29 10 26 C9 19 17 16 21 20 C23 13 34 13 35 21 C42 20 44 30 38 33 C38 36 35 36 33 36 Z"
        fill="#FFFFFF"
        stroke="#9AA0C3"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Path
        d="M17 28 Q19 30 21 28 M27 28 Q29 30 31 28"
        stroke={colors.text}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M36 10 L41 10 L36 15 L41 15"
        stroke="#9AA0C3"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  grid: { gap: spacing.sm },
  order: { fontFamily: fonts.black, textAlign: 'center', textAlignVertical: 'center', lineHeight: undefined },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: palette.sky.soft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  fogClip: { overflow: 'hidden', borderRadius: radius.lg },
  puff: { position: 'absolute' },
  cellSmall: { borderRadius: radius.md, borderWidth: 2.5 },
  cellTiny: { borderRadius: radius.sm, borderWidth: 2 },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.stage,
    borderWidth: 3,
    borderColor: colors.stageSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
