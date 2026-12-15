import { Check, Delete, Eye } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  MEMORY_START_LENGTH,
  checkSequence,
  chunkDigits,
  generateSequence,
  memoryBonus,
  nextLength,
  showDurationMs,
} from '@/games/logic/numberMemory';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { haptic } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { Prompt, Stage } from '../Layout';
import type { GameBodyProps } from '../types';

type Phase = 'show' | 'input' | 'feedback';

export function NumberMemoryBody({ difficulty, paused, practice, onAnswer }: GameBodyProps) {
  const [length, setLength] = useState(MEMORY_START_LENGTH[difficulty]);
  const [sequence, setSequence] = useState(() => generateSequence(MEMORY_START_LENGTH[difficulty], Math.random));
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('show');
  // Shorter phones (and the Duel screen, which adds power bars) need a tighter keypad.
  const { compact, short } = useCompactLayout();
  const keySize = short ? 'short' : compact ? 'compact' : 'normal';
  const [lastCorrect, setLastCorrect] = useState(false);
  const submitted = useRef(false);
  const showMs = showDurationMs(length, difficulty, practice);
  const bar = useSharedValue(1);

  // Show the number, then hide it. Restarts the viewing time after a pause.
  useEffect(() => {
    if (phase !== 'show' || paused) {
      cancelAnimation(bar);
      return;
    }
    bar.value = 1;
    bar.value = withTiming(0, { duration: showMs, easing: Easing.linear });
    const id = setTimeout(() => setPhase('input'), showMs);
    return () => clearTimeout(id);
  }, [phase, paused, sequence, showMs, bar]);

  // After feedback, move to the next number.
  useEffect(() => {
    if (phase !== 'feedback') return;
    const id = setTimeout(
      () => {
        const nextLen = nextLength(length, lastCorrect, difficulty);
        setLength(nextLen);
        setSequence(generateSequence(nextLen, Math.random));
        setInput('');
        submitted.current = false;
        setPhase('show');
      },
      lastCorrect ? 900 : 1700,
    );
    return () => clearTimeout(id);
  }, [phase, lastCorrect, length, difficulty]);

  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));

  const press = (digit: string) => {
    if (phase !== 'input' || paused || input.length >= length) return;
    haptic('tap');
    setInput((v) => v + digit);
  };

  const submit = () => {
    if (phase !== 'input' || paused || submitted.current || input.length !== length) return;
    submitted.current = true;
    const correct = checkSequence(input, sequence);
    setLastCorrect(correct);
    onAnswer(correct, { bonus: memoryBonus(length), sequenceLength: correct ? length : undefined });
    setPhase('feedback');
  };

  const slots = Array.from({ length }, (_, i) => input[i] ?? '');
  // Answer boxes follow the same groups as the number, and shrink so up to 12 fit on a phone.
  const groups = chunkDigits('x'.repeat(length)).map((g, k, all) => ({
    size: g.length,
    start: all.slice(0, k).reduce((n, x) => n + x.length, 0),
  }));
  const slotSize = length <= 6 ? SLOT.lg : length <= 9 ? SLOT.md : SLOT.sm;

  return (
    <View style={{ gap: short ? spacing.sm : spacing.md }}>
      <Prompt>
        {phase === 'show'
          ? 'Remember this number!'
          : phase === 'input'
            ? 'Type it back'
            : lastCorrect
              ? 'Perfect memory!'
              : 'So close!'}
      </Prompt>
      <Stage style={{ minHeight: short ? 88 : compact ? 116 : 150, gap: spacing.sm }}>
        {phase === 'show' ? (
          <>
            <Digits
              sequence={sequence}
              color="#FFFFFF"
              size={showSize(length)}
              label={`Number to remember: ${sequence.split('').join(' ')}`}
            />
            <View style={styles.timerTrack}>
              <Animated.View style={[styles.timerFill, barStyle]} />
            </View>
          </>
        ) : phase === 'input' ? (
          <>
            <Eye size={28} color={palette.mint.base} />
            <AppText color="#FFFFFFCC" variant="label">
              {`${length} digits — you've got this`}
            </AppText>
          </>
        ) : (
          <View style={{ alignItems: 'center', gap: 4 }} accessibilityLiveRegion="polite">
            <AppText color="#FFFFFFAA" variant="caption">
              The number was
            </AppText>
            <Digits
              sequence={sequence}
              color={palette.mint.base}
              size={showSize(length) - 6}
              label={`The number was ${sequence.split('').join(' ')}`}
            />
          </View>
        )}
      </Stage>

      <View style={styles.slots} accessible accessibilityLabel={`Your answer: ${input.split('').join(' ') || 'empty'}`}>
        {groups.map((group) => (
          <View key={group.start} style={styles.slotGroup}>
            {slots.slice(group.start, group.start + group.size).map((d, j) => {
              const i = group.start + j;
              const wrong = phase === 'feedback' && !lastCorrect && d !== sequence[i];
              return (
                <View
                  key={i}
                  style={[
                    styles.slot,
                    slotSize,
                    d ? { borderColor: palette.mint.deep } : null,
                    phase === 'feedback' &&
                      lastCorrect && { backgroundColor: colors.successSoft, borderColor: colors.success },
                    wrong && { backgroundColor: colors.gentleSoft, borderColor: colors.gentle },
                  ]}>
                  <AppText
                    style={{ fontFamily: fonts.black, fontSize: slotSize.fontSize, lineHeight: slotSize.height - 12 }}>
                    {d}
                  </AppText>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.pad} accessibilityLabel="Number pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <Key key={d} size={keySize} label={d} onPress={() => press(d)} disabled={phase !== 'input'} />
        ))}
        <Key
          size={keySize}
          label="Delete"
          icon={<Delete size={24} color={colors.textMuted} />}
          onPress={() => phase === 'input' && setInput((v) => v.slice(0, -1))}
          disabled={phase !== 'input' || input.length === 0}
        />
        <Key size={keySize} label="0" onPress={() => press('0')} disabled={phase !== 'input'} />
        <Key
          size={keySize}
          label="Check answer"
          icon={<Check size={26} color="#FFFFFF" strokeWidth={3} />}
          onPress={submit}
          primary
          disabled={phase !== 'input' || input.length !== length}
        />
      </View>
    </View>
  );
}

/** Big digits for the number to remember, shown in groups; long numbers get smaller and may wrap between groups. */
function Digits({ sequence, color, size, label }: { sequence: string; color: string; size: number; label: string }) {
  return (
    <View style={styles.digits} accessible accessibilityLabel={label}>
      {chunkDigits(sequence).map((group, i) => (
        <AppText
          key={i}
          color={color}
          style={{
            fontFamily: fonts.black,
            fontSize: size,
            lineHeight: Math.round(size * 1.2),
            letterSpacing: size / 12,
          }}>
          {group}
        </AppText>
      ))}
    </View>
  );
}

/** Font size for the shown number, by digit count — sized so 12 digits fit a 320pt-wide phone. */
function showSize(length: number): number {
  if (length <= 5) return 46;
  if (length <= 7) return 40;
  if (length <= 9) return 34;
  return 30;
}

const SLOT = {
  lg: { width: 36, height: 46, fontSize: 22 },
  md: { width: 30, height: 42, fontSize: 20 },
  sm: { width: 22, height: 38, fontSize: 17 },
} as const;

function Key({
  label,
  icon,
  onPress,
  disabled,
  primary,
  size = 'normal',
}: {
  size?: 'normal' | 'compact' | 'short';
  label: string;
  icon?: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        size !== 'normal' && { height: size === 'short' ? 44 : 48 },
        primary && { backgroundColor: palette.mint.deep, borderColor: '#065F46' },
        {
          borderBottomWidth: pressed ? 2 : 4,
          transform: [{ translateY: pressed ? 2 : 0 }],
          opacity: disabled ? 0.45 : 1,
        },
      ]}>
      {icon ?? <AppText style={{ fontFamily: fonts.black, fontSize: 24, lineHeight: 30 }}>{label}</AppText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  timerTrack: { width: '70%', height: 8, borderRadius: 4, backgroundColor: colors.stageSoft, overflow: 'hidden' },
  timerFill: { height: '100%', backgroundColor: palette.mint.base, borderRadius: 4 },
  digits: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 0 },
  slots: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 8, rowGap: 6 },
  slotGroup: { flexDirection: 'row', gap: 4 },
  slot: {
    borderRadius: radius.sm,
    borderWidth: 2.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, justifyContent: 'center' },
  key: {
    width: '31.5%',
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
