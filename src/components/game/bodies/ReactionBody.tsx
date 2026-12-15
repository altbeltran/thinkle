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

import { MAX_SKY_LEVEL } from '@/games/logic/reaction';
import {
  REACTION_MESSAGES,
  createReactionController,
  type ReactionController,
  type ReactionView,
} from '@/games/logic/reactionController';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { Prompt } from '../Layout';
import type { AnswerExtra, GameBodyProps } from '../types';

function gridRows(columns: number): number[][] {
  return Array.from({ length: columns }, (_, r) => Array.from({ length: columns }, (_, c) => r * columns + c));
}

export function ReactionBody({ difficulty, paused, practice, correctSoFar, onAnswer }: GameBodyProps) {
  const reduceMotion = useReduceMotion();
  const { short } = useCompactLayout();
  const [view, setView] = useState<ReactionView>({
    phase: 'waiting',
    plan: null,
    message: REACTION_MESSAGES.waiting,
    caught: [],
    gone: [],
  });
  const controller = useRef<ReactionController | null>(null);
  const onAnswerRef = useRef(onAnswer);
  const progressRef = useRef(correctSoFar);
  useEffect(() => {
    onAnswerRef.current = onAnswer;
    progressRef.current = correctSoFar;
  });

  // A fresh controller runs while the game is active; pausing disposes it (and its stars).
  useEffect(() => {
    if (paused) return;
    const c = createReactionController({
      difficulty,
      practice,
      rng: Math.random,
      progress: () => progressRef.current,
      onView: setView,
      onAnswer: (success, extra?: AnswerExtra) => onAnswerRef.current(success, extra),
    });
    controller.current = c;
    c.start();
    return () => {
      c.dispose();
      controller.current = null;
    };
  }, [paused, difficulty, practice]);

  const phase = paused ? 'waiting' : view.phase;
  const plan = view.plan;
  const columns = plan?.columns ?? 3;
  const level = plan?.skyLevel ?? 1;
  const art = columns === 5 ? 34 : columns === 4 ? 46 : 64;
  const gap = columns === 5 ? spacing.xs : spacing.sm;
  const showing = phase === 'go';

  return (
    <View style={{ gap: short ? spacing.sm : spacing.lg }}>
      <Prompt>{paused ? 'Paused' : view.message}</Prompt>
      <View style={[styles.grid, { gap }]}>
        {gridRows(columns).map((row) => (
          <View key={`${columns}-${row[0]}`} style={[styles.row, { gap }]}>
            {row.map((cell) => {
              const isStar = showing && !!plan?.stars.includes(cell);
              const caught = isStar && view.caught.includes(cell);
              const star = isStar && !caught && !view.gone.includes(cell);
              const lifeMs = plan?.starLifeMs[plan.stars.indexOf(cell)] ?? 0;
              const cloud = showing && !!plan?.clouds.includes(cell);
              return (
                <Pressable
                  key={cell}
                  accessibilityRole="button"
                  accessibilityLabel={
                    star ? 'Star! Tap now' : cloud ? 'Sleepy cloud' : caught ? 'Caught star' : `Empty tile ${cell + 1}`
                  }
                  onPressIn={() => controller.current?.tap(cell)}
                  style={[
                    styles.cell,
                    columns === 4 && styles.cellSmall,
                    columns === 5 && styles.cellTiny,
                    star && { backgroundColor: palette.sunshine.soft, borderColor: palette.sunshine.base },
                    cloud && { backgroundColor: '#E7E9F5', borderColor: '#B9BED8' },
                    caught && { backgroundColor: palette.mint.soft, borderColor: palette.mint.base },
                  ]}>
                  {star || cloud ? (
                    <Animated.View entering={reduceMotion ? undefined : ZoomIn.duration(140)}>
                      {cloud ? <Cloud size={art} /> : <FadingStar size={art} lifeMs={lifeMs} />}
                    </Animated.View>
                  ) : caught ? (
                    <Caught size={art} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
        {plan && plan.fog > 0 && !paused && !reduceMotion ? <Fog thick={plan.fog === 2} /> : null}
      </View>
      <View style={styles.footer}>
        <SkyMeter level={level} />
        <AppText variant="caption" color={colors.textMuted} style={{ flexShrink: 1 }} numberOfLines={2}>
          {difficulty === 'easy' && level === 1 ? 'Tap each star fast!' : 'Tap stars. Leave sleepy clouds alone!'}
        </AppText>
      </View>
    </View>
  );
}

/** A star that shrinks and fades as its time runs out — so you can see which to grab first. */
function FadingStar({ size, lifeMs }: { size: number; lifeMs: number }) {
  const reduceMotion = useReduceMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion || lifeMs <= 0) return;
    t.value = withTiming(1, { duration: lifeMs, easing: Easing.in(Easing.quad) });
    return () => cancelAnimation(t);
  }, [lifeMs, reduceMotion, t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value * 0.6,
    transform: [{ scale: 1 - t.value * 0.45 }],
  }));
  return (
    <Animated.View style={style}>
      <Star size={size} />
    </Animated.View>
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

/** A little burst left behind where a star was caught. */
function Caught({ size }: { size: number }) {
  return (
    <Svg width={size * 0.7} height={size * 0.7} viewBox="0 0 48 48">
      <Path d={STAR_PATH} fill={palette.mint.base} opacity={0.35} />
      <Path
        d="M15 25 L21 31 L33 18"
        stroke={palette.mint.deep}
        strokeWidth={4.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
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
