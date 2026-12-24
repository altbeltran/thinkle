import { KeyRound, Lock } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import {
  MEMORY_START_LENGTH,
  chunkDigits,
  flashStepMs,
  generateSequence,
  memoryBonus,
  nextLength,
  pressDigit,
  showDurationMs,
  vaultAnswer,
  vaultLength,
  vaultTwist,
  type VaultState,
  type VaultTwist,
} from '@/games/logic/numberMemory';
import type { Difficulty } from '@/games/types';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound, stepFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { SparkBurst } from '../../ui/SparkBurst';
import { Prompt, Round, Stage, useStageHeight } from '../Layout';
import type { GameBodyProps } from '../types';

type Phase = 'show' | 'input' | 'open' | 'jammed';

interface Vault {
  id: number;
  sequence: string;
  twist: VaultTwist;
}

/** The short dark moment between two digits of a "flash" code. */
const FLASH_GAP_MS = 140;
const START: VaultState = { opened: 0, slips: 0 };

function newVault(id: number, length: number, opened: number): Vault {
  const twist = vaultTwist(opened, Math.random);
  return { id, twist, sequence: generateSequence(vaultLength(length, twist), Math.random) };
}

const WATCH: Record<VaultTwist, string> = {
  plain: 'Remember this code!',
  flash: 'Watch the digits one by one!',
  reverse: 'Type this one backwards!',
};

/**
 * Digit Vault: remember the code, then crack the vault lock by lock. Every right digit clicks
 * a lock open and turns the wheel. One wrong digit only costs the spare key.
 */
export function NumberMemoryBody({ difficulty, paused, correctSoFar, onAnswer }: GameBodyProps) {
  const [length, setLength] = useState(MEMORY_START_LENGTH[difficulty]);
  const [vault, setVault] = useState(() => newVault(0, MEMORY_START_LENGTH[difficulty], correctSoFar));
  const [phase, setPhase] = useState<Phase>('show');
  const [locks, setLocks] = useState<VaultState>(START);
  // The truth between two quick taps, before the screen has caught up.
  const locksRef = useRef(locks);
  const openedRef = useRef(correctSoFar);
  useEffect(() => {
    openedRef.current = correctSoFar;
  });
  const { short } = useCompactLayout();
  const [stageHeight, onStage] = useStageHeight();
  const { sequence, twist } = vault;
  const answer = vaultAnswer(sequence, twist);
  const over = phase === 'open' || phase === 'jammed';

  // After the door opens or jams, move to the next vault.
  useEffect(() => {
    if (!over) return;
    const id = setTimeout(
      () => {
        const next = nextLength(length, phase === 'open', difficulty);
        setLength(next);
        setVault((v) => newVault(v.id + 1, next, openedRef.current));
        locksRef.current = START;
        setLocks(START);
        setPhase('show');
      },
      phase === 'open' ? 950 : 1700,
    );
    return () => clearTimeout(id);
  }, [over, phase, length, difficulty]);

  const press = (digit: string) => {
    if (phase !== 'input' || paused || locksRef.current.opened === answer.length) return;
    const { state, result } = pressDigit(answer, locksRef.current, digit);
    if (state.slips > locksRef.current.slips) haptic('gentle');
    locksRef.current = state;
    setLocks(state);
    if (result === 'click') stepFeedback(state.opened);
    else if (result === 'spare') playSound('gentle');
    else {
      setPhase(result);
      if (result === 'open') playSound('whoosh');
      onAnswer(result === 'open', {
        bonus: memoryBonus(sequence.length, twist, state.slips),
        sequenceLength: result === 'open' ? sequence.length : undefined,
      });
    }
  };

  const message =
    phase === 'show'
      ? WATCH[twist]
      : phase === 'open'
        ? locks.slips === 0
          ? 'Vault open! Perfect memory!'
          : 'Vault open!'
        : phase === 'jammed'
          ? 'So close! Here’s the code.'
          : locks.slips > 0
            ? 'Spare key used. Try that digit again!'
            : twist === 'reverse'
              ? 'Now type it BACKWARDS'
              : 'Crack the code!';

  const middle = Math.max(62, Math.min(176, stageHeight - 140));
  return (
    <Round>
      <Prompt>{message}</Prompt>
      <Stage scene="vault" onLayout={onStage}>
        <View style={{ height: middle, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
          {phase === 'show' ? (
            <CodeScreen
              key={`${vault.id}-${paused}`}
              vault={vault}
              difficulty={difficulty}
              paused={paused}
              tall={stageHeight >= 260}
              onDone={() => setPhase('input')}
            />
          ) : (
            <Door size={middle} turns={locks.opened} open={phase === 'open'} />
          )}
        </View>
        <Locks answer={answer} opened={locks.opened} phase={phase} />
        <View
          style={[styles.spare, { opacity: locks.slips > 0 ? 0.35 : 1 }]}
          accessible
          accessibilityLabel={locks.slips > 0 ? 'Spare key used' : 'One spare key'}>
          <KeyRound size={16} color={palette.sunshine.base} strokeWidth={2.8} />
          <AppText variant="caption" color={palette.sunshine.base} style={{ fontFamily: fonts.black }}>
            {locks.slips > 0 ? '0' : '1'}
          </AppText>
        </View>
      </Stage>
      <View style={styles.pad} accessibilityLabel="Number pad">
        {[
          ['1', '2', '3', '4', '5'],
          ['6', '7', '8', '9', '0'],
        ].map((row) => (
          <View key={row[0]} style={styles.padRow}>
            {row.map((d) => (
              <Key key={d} label={d} height={short ? 48 : 62} onPress={() => press(d)} disabled={phase !== 'input'} />
            ))}
          </View>
        ))}
      </View>
    </Round>
  );
}

/** Shows the code: all at once with a shrinking time bar, or one digit after another. */
function CodeScreen({
  vault: { sequence, twist },
  difficulty,
  paused,
  tall,
  onDone,
}: {
  vault: Vault;
  difficulty: Difficulty;
  paused: boolean;
  tall: boolean;
  onDone: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const flash = twist === 'flash';
  const [step, setStep] = useState(0);
  const [blank, setBlank] = useState(false);
  const bar = useSharedValue(1);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  const showMs = showDurationMs(sequence.length, difficulty);

  // A pause stops the show; it starts again from the first digit afterwards, so nothing is missed.
  useEffect(() => {
    if (paused || flash) return;
    bar.set(withTiming(0, { duration: showMs, easing: Easing.linear }));
    const id = setTimeout(() => doneRef.current(), showMs);
    return () => {
      clearTimeout(id);
      cancelAnimation(bar);
    };
  }, [paused, flash, showMs, bar]);
  useEffect(() => {
    if (paused || !flash) return;
    const id = setTimeout(
      () => {
        if (!blank) {
          if (step + 1 >= sequence.length) doneRef.current();
          else setBlank(true);
        } else {
          setBlank(false);
          setStep(step + 1);
        }
      },
      blank ? FLASH_GAP_MS : flashStepMs(difficulty),
    );
    return () => clearTimeout(id);
  }, [paused, flash, blank, step, sequence.length, difficulty]);
  const barStyle = useAnimatedStyle(() => ({ width: `${bar.get() * 100}%` }));

  if (flash) {
    return (
      <View style={styles.screen} accessible accessibilityLiveRegion="polite" accessibilityLabel={sequence[step]}>
        {blank ? null : (
          <Animated.View key={step} entering={reduceMotion ? undefined : ZoomIn.duration(120)}>
            <AppText
              color="#FFFFFF"
              style={{ fontFamily: fonts.black, fontSize: tall ? 96 : 52, lineHeight: tall ? 108 : 58 }}>
              {sequence[step]}
            </AppText>
          </Animated.View>
        )}
      </View>
    );
  }
  return (
    <View style={styles.screen}>
      <Digits sequence={sequence} tall={tall} />
      <View style={styles.timerTrack}>
        <Animated.View style={[styles.timerFill, barStyle]} />
      </View>
    </View>
  );
}

/** Big digits for the code, shown in groups; long codes get smaller and may wrap between groups. */
function Digits({ sequence, tall }: { sequence: string; tall: boolean }) {
  const n = sequence.length;
  // Sized so 12 digits fit a 320pt-wide phone.
  const size = Math.round((n <= 5 ? 44 : n <= 7 ? 36 : n <= 9 ? 30 : 24) * (tall ? 1.25 : 1));
  return (
    <View style={styles.digits} accessible accessibilityLabel={`Code to remember: ${[...sequence].join(' ')}`}>
      {chunkDigits(sequence).map((group, i) => (
        <AppText
          key={i}
          color="#FFFFFF"
          style={{
            fontFamily: fonts.black,
            fontSize: size,
            lineHeight: Math.round(size * 1.15),
            letterSpacing: size / 12,
          }}>
          {group}
        </AppText>
      ))}
    </View>
  );
}

/** The vault door: its wheel turns with every lock, and it swings open at the end. */
function Door({ size, turns, open }: { size: number; turns: number; open: boolean }) {
  const reduceMotion = useReduceMotion();
  const wheel = useSharedValue(turns * 60);
  const swing = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    wheel.set(reduceMotion ? turns * 60 : withSpring(turns * 60, { damping: 12, stiffness: 180 }));
  }, [turns, reduceMotion, wheel]);
  useEffect(() => {
    swing.set(
      reduceMotion ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: 380, easing: Easing.out(Easing.quad) }),
    );
  }, [open, reduceMotion, swing]);
  const wheelStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wheel.get()}deg` }] }));
  const doorStyle = useAnimatedStyle(() => ({
    opacity: 1 - swing.get() * 0.15,
    transform: [{ perspective: 500 }, { rotateY: `${swing.get() * -78}deg` }],
  }));
  return (
    <View
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <SparkBurst trigger={open ? 1 : 0} size={size * 1.7} />
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Circle cx={50} cy={50} r={48} fill="#101C27" stroke="#6C8C99" strokeWidth={4} />
        <Circle cx={50} cy={50} r={40} fill="#5A3D0C" />
        <Circle cx={50} cy={50} r={32} fill={palette.sunshine.base} opacity={0.5} />
        <Path
          d="M50 26 L56.5 41 L73 42.5 L60.5 53.3 L64.2 69.5 L50 61 L35.8 69.5 L39.5 53.3 L27 42.5 L43.5 41 Z"
          fill={palette.sunshine.base}
          stroke="#FFFFFF"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, styles.hinge, doorStyle]}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
          <Circle cx={50} cy={50} r={43} fill="#8FB0BC" stroke="#DCE9EE" strokeWidth={3} />
          <Circle cx={50} cy={50} r={33} fill="#6F919E" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <Circle key={i} cx={50 + Math.cos(a) * 38} cy={50 + Math.sin(a) * 38} r={2.6} fill="#4B6B78" />;
          })}
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, wheelStyle]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <G stroke="#F4F9FB" strokeWidth={6} strokeLinecap="round">
              <Path d="M50 28 V72 M31 39 L69 61 M69 39 L31 61" />
            </G>
            <Circle cx={50} cy={50} r={16} fill="none" stroke="#F4F9FB" strokeWidth={5} />
            <Circle cx={50} cy={50} r={7} fill={palette.mint.base} />
            <Rect x={47} y={22} width={6} height={8} rx={3} fill={palette.sunshine.base} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** One lock per digit, in the same groups as the code. Open locks show their digit. */
function Locks({ answer, opened, phase }: { answer: string; opened: number; phase: Phase }) {
  const length = answer.length;
  const size = length <= 6 ? SLOT.lg : length <= 9 ? SLOT.md : SLOT.sm;
  const groups = chunkDigits('x'.repeat(length)).map((g, k, all) => ({
    size: g.length,
    start: all.slice(0, k).reduce((n, x) => n + x.length, 0),
  }));
  return (
    <View
      style={styles.slots}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={
        phase === 'jammed' ? `The code was ${[...answer].join(' ')}` : `${opened} of ${length} locks open`
      }>
      {groups.map((group) => (
        <View key={group.start} style={styles.slotGroup}>
          {Array.from({ length: group.size }, (_, j) => {
            const i = group.start + j;
            const isOpen = i < opened;
            const told = phase === 'jammed' && !isOpen;
            const next = phase === 'input' && i === opened;
            return (
              <View
                key={i}
                style={[
                  styles.slot,
                  { width: size.width, height: size.height },
                  isOpen && styles.slotOpen,
                  told && styles.slotTold,
                  next && { borderColor: palette.sunshine.base },
                ]}>
                {isOpen || told ? (
                  <AppText
                    color={isOpen ? palette.mint.deep : '#FFFFFF'}
                    style={{ fontFamily: fonts.black, fontSize: size.fontSize, lineHeight: size.fontSize + 6 }}>
                    {answer[i]}
                  </AppText>
                ) : (
                  <Lock size={size.fontSize - 5} color={next ? palette.sunshine.base : '#A9C2CC'} strokeWidth={2.8} />
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const SLOT = {
  lg: { width: 36, height: 42, fontSize: 22 },
  md: { width: 28, height: 38, fontSize: 20 },
  sm: { width: 21, height: 32, fontSize: 16 },
} as const;

function Key({
  label,
  height,
  onPress,
  disabled,
}: {
  label: string;
  height: number;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        {
          height,
          borderBottomWidth: pressed ? 2 : 5,
          transform: [{ translateY: pressed ? 2 : 0 }],
          opacity: disabled ? 0.5 : 1,
        },
      ]}>
      <AppText style={{ fontFamily: fonts.black, fontSize: 26, lineHeight: 32 }}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 6 },
  timerTrack: { width: '70%', height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  timerFill: { height: '100%', backgroundColor: palette.mint.base, borderRadius: 4 },
  digits: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14 },
  hinge: { transformOrigin: 'left' },
  spare: { position: 'absolute', top: 10, right: 14, flexDirection: 'row', alignItems: 'center', gap: 3 },
  slots: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 5,
    marginTop: spacing.sm,
  },
  slotGroup: { flexDirection: 'row', gap: 4 },
  slot: {
    borderRadius: 10,
    borderWidth: 2.5,
    borderColor: '#54727F',
    backgroundColor: '#16242F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotOpen: { backgroundColor: palette.mint.soft, borderColor: palette.mint.base },
  slotTold: { backgroundColor: colors.stageSoft, borderColor: '#FFFFFF' },
  pad: { gap: spacing.xs },
  padRow: { flexDirection: 'row', gap: spacing.xs },
  key: {
    flex: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
