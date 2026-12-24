import { Image } from 'expo-image';
import { useCallback, useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useMotion';
import { MO_ART, type MoMood } from './student/art';

const LABELS: Record<MoMood, string> = {
  happy: 'Mo the brain, smiling',
  excited: 'Mo the brain, cheering with arms up',
  encouraging: 'Mo the brain, winking with a thumbs up',
  curious: 'Mo the brain, wondering',
  lost: 'Mo the brain, gray and fast asleep in the fog',
};

/** Mo, the little brain who floats along with the student: helping, explaining and cheering. */
export function Mo({
  mood = 'happy',
  size = 120,
  animated = true,
  cheerKey = 0,
  onPress,
}: {
  mood?: MoMood;
  size?: number;
  /** Floats gently up and down. Always still with reduced motion. */
  animated?: boolean;
  /** Change this to make Mo jump for joy. */
  cheerKey?: number;
  onPress?: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const float = useSharedValue(0);
  const jump = useSharedValue(0);

  useEffect(() => {
    if (!animated || reduceMotion) {
      cancelAnimation(float);
      float.set(0);
      return;
    }
    const half = { duration: 1300, easing: Easing.inOut(Easing.quad) };
    float.set(withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1));
    return () => cancelAnimation(float);
  }, [animated, reduceMotion, float]);

  const cheer = useCallback(() => {
    if (reduceMotion) return;
    jump.set(
      withSequence(
        withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 220 }),
      ),
    );
  }, [reduceMotion, jump]);
  useEffect(() => {
    if (cheerKey) cheer();
  }, [cheerKey, cheer]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -(float.get() * 0.07 + jump.get() * 0.16) * size },
      { rotate: `${(float.get() - 0.5) * 4 + jump.get() * 9}deg` },
    ],
  }));
  const picture = (
    <Animated.View style={style}>
      <Image
        source={MO_ART[mood]}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessible={false}
        pointerEvents="none"
      />
    </Animated.View>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={LABELS[mood]}>
        {picture}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={LABELS[mood]}
      hitSlop={6}
      onPress={() => {
        cheer();
        onPress();
      }}>
      {picture}
    </Pressable>
  );
}
