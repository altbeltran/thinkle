import { Check, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { colors } from '@/theme/tokens';
import type { OptionState } from './useChoiceRounds';

/** What a screen reader adds after an answer's name. */
export const STATE_LABEL: Record<OptionState, string> = {
  idle: '',
  picked: ', chosen',
  correct: ', correct!',
  wrong: ', not quite',
  reveal: ', this was the right answer',
  dimmed: '',
};

export const ANSWER_LOOK: Record<OptionState, { bg: string; border: string; fg: string }> = {
  idle: { bg: colors.surface, border: colors.border, fg: colors.text },
  picked: { bg: colors.surfaceMuted, border: colors.primary, fg: colors.text },
  dimmed: { bg: colors.surface, border: colors.border, fg: colors.text },
  correct: { bg: colors.successSoft, border: colors.success, fg: colors.success },
  reveal: { bg: colors.surface, border: colors.success, fg: colors.success },
  wrong: { bg: colors.gentleSoft, border: colors.gentle, fg: colors.gentle },
};

/**
 * Right answers pop, wrong ones give a small, friendly wobble, and the correct
 * answer gives a little nudge when it is revealed.
 */
export function useAnswerMotion(state: OptionState) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const shift = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    if (state === 'correct') {
      scale.set(withSequence(withTiming(1.08, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 240 })));
    } else if (state === 'wrong') {
      shift.set(
        withSequence(
          withTiming(-6, { duration: 45 }),
          withRepeat(withTiming(6, { duration: 80 }), 3, true),
          withTiming(0, { duration: 45 }),
        ),
      );
    } else if (state === 'reveal') {
      scale.set(withDelay(180, withSequence(withTiming(1.05, { duration: 140 }), withSpring(1, { damping: 8 }))));
    }
  }, [state, reduceMotion, scale, shift]);
  return useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }, { scale: scale.get() }] }));
}

/** A tick or a cross in the corner, so right and wrong never rely on color alone. */
export function AnswerMark({ state }: { state: OptionState }) {
  if (state !== 'correct' && state !== 'reveal' && state !== 'wrong') return null;
  const Mark = state === 'wrong' ? X : Check;
  return (
    <View style={[styles.mark, { backgroundColor: state === 'wrong' ? colors.gentle : colors.success }]}>
      <Mark size={16} color="#FFFFFF" strokeWidth={3.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
});
