import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { getColor } from '@/games/colors';
import type { ChoiceOption } from '@/games/types';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { colors, fonts, radius, touchTarget } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { SparkBurst } from '../ui/SparkBurst';
import { ANSWER_LOOK, AnswerMark, STATE_LABEL, useAnswerMotion } from './answerLook';
import { ColorSymbol } from './ColorSymbol';
import type { OptionState } from './useChoiceRounds';

export interface AnswerButtonProps {
  option: ChoiceOption;
  state: OptionState;
  onPress: () => void;
  /** "text" shows the label; "shape" shows the color's own shape on a dark stone. */
  display?: 'text' | 'shape';
  big?: boolean;
  disabled?: boolean;
  /** Tapping a chosen button lets go of it again. */
  toggle?: boolean;
}

export function AnswerButton({
  option,
  state,
  onPress,
  display = 'text',
  big,
  disabled,
  toggle = false,
}: AnswerButtonProps) {
  const { short } = useCompactLayout();
  // On small phones four answers share a row, so long numbers get a smaller font.
  const fontSize = short ? (option.label.length > 3 ? 17 : 21) : big ? 28 : 21;
  const color = option.colorKey ? getColor(option.colorKey) : null;
  const shape = display === 'shape' && color;
  const look = ANSWER_LOOK[state];
  const motion = useAnswerMotion(state);
  const off = disabled || !(state === 'idle' || (toggle && state === 'picked'));

  return (
    <Animated.View style={[styles.wrap, state === 'correct' && { zIndex: 2 }, motion]}>
      <SparkBurst trigger={state === 'correct' ? 1 : 0} size={190} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${option.label}${STATE_LABEL[state]}`}
        accessibilityState={{ disabled: off, selected: state === 'picked' }}
        disabled={off}
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          { minHeight: big && !short ? 76 : 64 },
          {
            backgroundColor: shape ? colors.stage : look.bg,
            borderColor: shape && state === 'idle' ? '#5A5690' : look.border,
            borderBottomWidth: pressed || state === 'picked' ? 2 : 5,
            transform: [{ translateY: pressed || state === 'picked' ? 2 : 0 }],
            opacity: state === 'dimmed' ? 0.45 : 1,
          },
        ]}>
        {shape ? (
          <ColorSymbol symbol={color.symbol} size={38} color={color.hex} />
        ) : (
          <AppText
            variant="heading"
            color={look.fg}
            style={{ fontFamily: fonts.black, fontSize, lineHeight: fontSize + 6 }}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {option.label}
          </AppText>
        )}
        <AnswerMark state={state} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: touchTarget },
  base: {
    flex: 1,
    minWidth: touchTarget,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
});
