import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { getColor } from '@/games/colors';
import type { ChoiceOption } from '@/games/types';
import { fonts, radius, touchTarget } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { SparkBurst } from '../ui/SparkBurst';
import { ANSWER_LOOK, AnswerMark, STATE_LABEL, useAnswerMotion } from './answerLook';
import { ColorSymbol } from './ColorSymbol';
import type { OptionState } from './useChoiceRounds';

/** An answer in Ink Trick: a pot of paint with a name on it. The paint may lie; the name never does. */
export function PaintPot({
  option,
  paintKey,
  state,
  index,
  over,
  onPress,
  disabled,
  colorHelper,
  short,
}: {
  option: ChoiceOption;
  paintKey: string;
  state: OptionState;
  index: number;
  /** Which pot a dragged word hangs over right now; -1 for none. */
  over: SharedValue<number>;
  onPress: () => void;
  disabled: boolean;
  colorHelper: boolean;
  short: boolean;
}) {
  const paint = getColor(paintKey);
  const look = ANSWER_LOOK[state];
  const motion = useAnswerMotion(state);
  const lift = useDerivedValue(() => withSpring(over.get() === index ? 1 : 0, { damping: 14, stiffness: 260 }));
  const lifted = useAnimatedStyle(() => ({
    transform: [{ translateY: -lift.get() * 8 }, { scale: 1 + lift.get() * 0.07 }],
  }));
  const off = disabled || state !== 'idle';
  return (
    <Animated.View style={[styles.wrap, state === 'correct' && { zIndex: 2 }, motion]}>
      <SparkBurst trigger={state === 'correct' ? 1 : 0} size={170} />
      <Animated.View style={[styles.fill, lifted]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${option.label} pot${STATE_LABEL[state]}`}
          accessibilityState={{ disabled: off }}
          disabled={off}
          onPress={onPress}
          style={({ pressed }) => [
            styles.card,
            short && { paddingVertical: 4 },
            {
              backgroundColor: look.bg,
              borderColor: look.border,
              borderBottomWidth: pressed ? 2 : 5,
              transform: [{ translateY: pressed ? 2 : 0 }],
              opacity: state === 'dimmed' ? 0.45 : 1,
            },
          ]}>
          <View>
            <Svg width={short ? 46 : 58} height={short ? 40 : 50} viewBox="0 0 64 56">
              <Path
                d="M8 14 L12 47 Q32 58 52 47 L56 14 Z"
                fill="#EDEAF8"
                stroke="#C9C2E3"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              <Ellipse cx={32} cy={14} rx={25} ry={9} fill={paint.hex} stroke="#C9C2E3" strokeWidth={2.5} />
              <Path d="M14 18 Q14 36 19 36 Q24 36 23 21 Z" fill={paint.hex} />
              <Path d="M38 22 Q38 31 42 31 Q46 31 46 20 Z" fill={paint.hex} />
              <Ellipse cx={26} cy={11.5} rx={9} ry={2.6} fill="#FFFFFF" opacity={0.45} />
            </Svg>
            {colorHelper ? (
              <View style={styles.symbol}>
                <ColorSymbol symbol={paint.symbol} size={17} />
              </View>
            ) : null}
          </View>
          <AppText
            color={look.fg}
            numberOfLines={1}
            style={{ fontFamily: fonts.black, fontSize: short ? 12 : 15, lineHeight: short ? 17 : 20 }}>
            {option.label}
          </AppText>
          <AnswerMark state={state} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: touchTarget },
  fill: { flex: 1 },
  card: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 8,
  },
  symbol: { position: 'absolute', left: 0, right: 0, bottom: 3, alignItems: 'center' },
});
