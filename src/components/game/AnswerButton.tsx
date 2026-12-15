import { Check, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { getColor } from '@/games/colors';
import type { ChoiceOption } from '@/games/types';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, radius, touchTarget } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { ColorSymbol } from './ColorSymbol';
import type { OptionState } from './useChoiceRounds';

export interface AnswerButtonProps {
  option: ChoiceOption;
  state: OptionState;
  onPress: () => void;
  /** "text" shows the label (with an optional color dot); "swatch" shows a color tile. */
  display?: 'text' | 'swatch';
  showDot?: boolean;
  /** Shows a different color in the dot than the label names (Ink Trick's "sneaky dots"). */
  dotColorKey?: string;
  colorHelper?: boolean;
  big?: boolean;
  disabled?: boolean;
}

const STATE_LABEL: Record<OptionState, string> = {
  idle: '',
  correct: ', correct!',
  wrong: ', not quite',
  reveal: ', this was the right answer',
  dimmed: '',
};

export function AnswerButton({
  option,
  state,
  onPress,
  display = 'text',
  showDot,
  dotColorKey,
  colorHelper,
  big,
  disabled,
}: AnswerButtonProps) {
  const color = option.colorKey ? getColor(option.colorKey) : null;
  const dot = dotColorKey ? getColor(dotColorKey) : color;
  const isSwatch = display === 'swatch' && color;
  const look = LOOKS[state];
  const reduceMotion = useReduceMotion();

  // Right answers pop, wrong ones give a small, friendly wobble, and the correct
  // answer gives a little nudge when it is revealed.
  const scale = useSharedValue(1);
  const shift = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    if (state === 'correct') {
      scale.value = withSequence(withTiming(1.08, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 240 }));
    } else if (state === 'wrong') {
      shift.value = withSequence(
        withTiming(-6, { duration: 45 }),
        withRepeat(withTiming(6, { duration: 80 }), 3, true),
        withTiming(0, { duration: 45 }),
      );
    } else if (state === 'reveal') {
      scale.value = withDelay(180, withSequence(withTiming(1.05, { duration: 140 }), withSpring(1, { damping: 8 })));
    }
  }, [state, reduceMotion, scale, shift]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }, { scale: scale.value }] }));

  return (
    <Animated.View style={[styles.wrap, motion]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${option.label}${STATE_LABEL[state]}`}
        accessibilityState={{ disabled: disabled || state !== 'idle' }}
        disabled={disabled || state !== 'idle'}
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          { minHeight: big ? 76 : 64 },
          {
            backgroundColor: isSwatch ? color.hex : look.bg,
            borderColor: look.border,
            borderBottomWidth: pressed ? 2 : 5,
            transform: [{ translateY: pressed ? 2 : 0 }],
            opacity: state === 'dimmed' ? 0.45 : 1,
          },
        ]}>
        {isSwatch ? (
          colorHelper ? (
            <ColorSymbol symbol={color.symbol} size={30} />
          ) : null
        ) : (
          <View style={styles.row}>
            {showDot && dot ? (
              <View style={[styles.dot, { backgroundColor: dot.hex }]}>
                {colorHelper ? <ColorSymbol symbol={dot.symbol} size={14} /> : null}
              </View>
            ) : null}
            <AppText
              variant="heading"
              color={look.fg}
              style={{ fontFamily: fonts.black, fontSize: big ? 28 : 20, lineHeight: big ? 34 : 26 }}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {option.label}
            </AppText>
          </View>
        )}
        {state === 'correct' || state === 'reveal' ? (
          <View style={[styles.mark, { backgroundColor: colors.success }]}>
            <Check size={16} color="#FFFFFF" strokeWidth={3.5} />
          </View>
        ) : null}
        {state === 'wrong' ? (
          <View style={[styles.mark, { backgroundColor: colors.gentle }]}>
            <X size={16} color="#FFFFFF" strokeWidth={3.5} />
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const LOOKS: Record<OptionState, { bg: string; border: string; fg: string }> = {
  idle: { bg: colors.surface, border: colors.border, fg: colors.text },
  dimmed: { bg: colors.surface, border: colors.border, fg: colors.text },
  correct: { bg: colors.successSoft, border: colors.success, fg: colors.success },
  reveal: { bg: colors.surface, border: colors.success, fg: colors.success },
  wrong: { bg: colors.gentleSoft, border: colors.gentle, fg: colors.gentle },
};

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: touchTarget * 2 },
  base: {
    flex: 1,
    minWidth: touchTarget * 2,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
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
  },
});
