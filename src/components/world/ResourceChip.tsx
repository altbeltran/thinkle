import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { useReduceMotion } from '@/hooks/useMotion';
import { useRollingNumber } from '@/hooks/useRollingNumber';
import { tapFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, shadows } from '@/theme/tokens';
import { RESOURCES, shortAmount, type ResourceId } from '@/world/resources';
import { ResourceIcon } from './ResourceIcon';

export const RESOURCE_ROW = 40;

const EDGE: Record<ResourceId, string> = {
  gold: palette.sunshine.base,
  wood: palette.peach.base,
  stone: '#B9BED6',
  crystal: palette.sky.base,
};

/** How much you have of one resource. New amounts count up, and the picture jumps. */
export function ResourceChip({
  id,
  amount,
  awake,
  tight,
  onPress,
}: {
  id: ResourceId;
  amount: number;
  /** The village is on screen, so there is someone to count for. */
  awake: boolean;
  /** Smaller, with shorter numbers, so four fit on a narrow phone. */
  tight: boolean;
  onPress: () => void;
}) {
  const { name } = RESOURCES.find((r) => r.id === id)!;
  const reduceMotion = useReduceMotion();
  const shown = useRollingNumber(amount, awake);
  const had = useRef(amount);
  const jump = useSharedValue(1);
  useEffect(() => {
    if (!awake || had.current === amount) return;
    if (amount > had.current && !reduceMotion) {
      jump.set(withSequence(withTiming(1.35, { duration: 160 }), withSpring(1, { damping: 7, stiffness: 260 })));
    }
    had.current = amount;
  }, [amount, awake, reduceMotion, jump]);
  const picture = useAnimatedStyle(() => ({ transform: [{ scale: jump.get() }] }));
  const icon = tight ? 30 : 36;
  /** How far the picture sticks out of the pill. */
  const out = tight ? 5 : 9;

  return (
    <Bouncy
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={`${amount} ${name}`}
      accessibilityHint="Shows how to earn more"
      hitSlop={4}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={styles.chip}>
      <View
        style={[styles.pill, shadows.soft, { borderColor: EDGE[id], marginLeft: out, paddingLeft: icon - out - 3 }]}>
        <AppText variant="label" numberOfLines={1} style={[styles.amount, tight ? styles.amountTight : null]}>
          {shortAmount(shown, tight)}
        </AppText>
      </View>
      <Animated.View style={[styles.picture, picture]}>
        <ResourceIcon id={id} size={icon} />
      </Animated.View>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  chip: { flex: 1, height: RESOURCE_ROW, justifyContent: 'center' },
  // The pill tucks in behind the picture, like the level bar behind its star.
  pill: {
    height: 34,
    paddingRight: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderRadius: radius.pill,
  },
  amount: { fontFamily: fonts.black },
  amountTight: { fontSize: 13 },
  picture: { position: 'absolute', left: 0 },
});
