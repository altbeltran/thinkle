import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import Svg, { Ellipse, Path } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';
import { useOutfit } from '@/store/wardrobe';
import { HAIR_COLORS, SCHOOL_COLORS, SHOE_COLORS, SKIN_COLORS, type Outfit } from '@/student/wardrobe';
import { Mo } from './Mo';
import { BODY_ART, GLASSES_ART, HAIR_ART, HAT_ART, SHOES_ART, type Mood } from './student/art';
import { Sparkle } from './ui/Backdrop';
import { SparkBurst } from './ui/SparkBurst';

const LABELS: Record<Mood, string> = {
  happy: 'waving hello',
  excited: 'cheering with arms up',
  encouraging: 'winking with a thumbs up',
  curious: 'thinking',
};
/** A look that was handed in may belong to another player. */
const labelOf = (mood: Mood, outfit?: Outfit) => `${outfit ? 'Student' : 'Your student'}, ${LABELS[mood]}`;

/** The student's picture has more empty space around it than a creature's; multiply by this to look the same size. */
export const MATCH_MONSTER = 1.2;
/** How big Mo is beside the student. */
const MO_SIZE = 0.37;

export interface StudentProps {
  mood?: Mood;
  size?: number;
  /** Breathes gently, while Mo floats. Always still with reduced motion. */
  animated?: boolean;
  /** Mo floats beside the student. */
  mo?: boolean;
  /** Makes the student tappable: a hop, and then this runs. */
  onPress?: () => void;
  /** Shows this look instead of the player's own (for trying things on, and for other players). */
  outfit?: Outfit;
  /** Change this for a hop of joy (a right answer). */
  cheerKey?: number;
}

/** The main character: the player's own student, with Mo floating along. */
export function Student({
  mood = 'happy',
  size = 140,
  animated = true,
  mo = true,
  onPress,
  outfit,
  cheerKey = 0,
}: StudentProps) {
  const reduceMotion = useReduceMotion();
  const breath = useSharedValue(0);
  const hop = useSharedValue(0);

  useEffect(() => {
    if (!animated || reduceMotion) {
      cancelAnimation(breath);
      breath.set(0);
      return;
    }
    const half = { duration: 950, easing: Easing.inOut(Easing.quad) };
    breath.set(withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1));
    return () => cancelAnimation(breath);
  }, [animated, reduceMotion, breath]);

  const jump = useCallback(() => {
    if (reduceMotion) return;
    // Bend the knees, spring up, land with a little wobble.
    hop.set(
      withSequence(
        withTiming(-0.5, { duration: 90 }),
        withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 260, mass: 0.7 }),
      ),
    );
  }, [reduceMotion, hop]);
  useEffect(() => {
    if (cheerKey) jump();
  }, [cheerKey, jump]);

  // Everything moves from the feet, so the student stands on the ground.
  const style = useAnimatedStyle(() => {
    const up = breath.get();
    const h = hop.get();
    return {
      transform: [
        { translateY: -Math.max(0, h) * size * 0.16 },
        { scaleY: 1 + up * 0.022 + h * 0.07 },
        { scaleX: 1 - up * 0.01 - h * 0.05 },
      ],
    };
  });

  const [boops, setBoops] = useState(0);
  const boop = () => {
    jump();
    setBoops((n) => n + 1);
    onPress?.();
  };

  return (
    <Pressable
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={labelOf(mood, outfit)}
      accessibilityHint={onPress ? 'Tap to say hi' : undefined}
      onPress={boop}
      hitSlop={8}
      style={{ width: size, height: size }}>
      <SparkBurst trigger={boops} size={size * 1.5} />
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Ellipse cx={100} cy={187} rx={40} ry={7} fill="#2B2350" opacity={0.13} />
      </Svg>
      <Animated.View style={[styles.feet, { width: size, height: size }, style]}>
        <StudentPicture mood={mood} size={size} outfit={outfit} />
      </Animated.View>
      {mo ? (
        <View pointerEvents="none" style={[styles.mo, { top: size * 0.05, left: size * -0.05 }]}>
          <Mo mood={mood} size={size * MO_SIZE} animated={animated} cheerKey={boops + cheerKey} />
        </View>
      ) : null}
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill} pointerEvents="none">
        {mood === 'excited' ? (
          <>
            <Sparkle x={176} y={36} size={10} color="#FCD34D" />
            <Sparkle x={188} y={72} size={6} color="#60A5FA" />
            <Sparkle x={14} y={110} size={7} color="#A78BFA" />
          </>
        ) : null}
        {mood === 'curious' ? (
          <Path
            d="M166 32 Q166 20 176 20 Q186 20 186 30 Q186 38 177 41 L177 48 M177 56 L177 57"
            stroke="#A78BFA"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
    </Pressable>
  );
}

/** Which part of the picture fills the frame: how much closer, and what is in the middle (0 to 1 from the top). */
const CROPS = {
  head: { closer: 1.95, middle: 0.4 },
  hat: { closer: 1.5, middle: 0.35 },
  body: { closer: 2.2, middle: 0.78 },
  feet: { closer: 3.1, middle: 0.88 },
} as const;
export type Crop = keyof typeof CROPS;

/** Just the picture of a student, whole or close up, without Mo or movement. */
export function StudentPicture({
  mood = 'happy',
  size,
  outfit,
  crop,
  shadow,
}: {
  mood?: Mood;
  size: number;
  outfit?: Outfit;
  crop?: Crop;
  /** Shows only the outline, in this color. */
  shadow?: string;
}) {
  const wearing = useOutfit();
  const { hat, glasses, color, shoes, wears, skin, hair, hairColor } = outfit ?? wearing;
  const body = BODY_ART[wears][mood];
  // Parts load one by one. The student stays hidden until the first full set is there, never half dressed.
  const [loaded, setLoaded] = useState(0);
  const parts = 7 + (glasses === 'none' ? 0 : 1) + (hat === 'none' ? 0 : 1);
  const [hasBody, setHasBody] = useState(false);
  const [ready, setReady] = useState(false);
  if (!ready && loaded >= parts) setReady(true);
  const count = () => setLoaded((n) => n + 1);
  useEffect(() => {
    if (ready || !hasBody) return;
    // Better a missing shoe than no student, should another part ever fail to report back.
    const id = setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(id);
  }, [ready, hasBody]);
  const cropped = crop ? CROPS[crop] : null;
  const full = Math.round(size * (cropped?.closer ?? 1));
  const layer = (source: number, tint?: string, onEnd = count) => (
    <Image
      source={source}
      tintColor={shadow ?? tint}
      style={[styles.layer, { width: full, height: full }]}
      contentFit="contain"
      accessible={false}
      onLoad={ready ? undefined : onEnd}
      onError={ready ? undefined : onEnd}
    />
  );
  const picture = (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: full, height: full, opacity: ready ? 1 : 0 },
        cropped && {
          position: 'absolute',
          left: (size - full) / 2,
          top: Math.min(0, Math.max(size - full, size / 2 - full * cropped.middle)),
        },
      ]}>
      {layer(body.skin, SKIN_COLORS[skin], () => {
        setHasBody(true);
        count();
      })}
      {layer(body.uniform, SCHOOL_COLORS[color].uniform)}
      {layer(body.bag, SCHOOL_COLORS[color].bag)}
      {layer(SHOES_ART, SHOE_COLORS[shoes])}
      {layer(body.light)}
      {layer(HAIR_ART[hair].shape, HAIR_COLORS[hairColor])}
      {layer(HAIR_ART[hair].light)}
      {glasses === 'none' ? null : layer(GLASSES_ART[glasses])}
      {hat === 'none' ? null : layer(HAT_ART[hat])}
    </View>
  );
  if (!cropped) return picture;
  return <View style={{ width: size, height: size, overflow: 'hidden' }}>{picture}</View>;
}

/** A round picture of the student's face, for lists and small places. */
export function StudentFace({
  size = 48,
  mood = 'happy',
  outfit,
  cheerKey = 0,
  background = '#DCEBFF',
}: {
  size?: number;
  mood?: Mood;
  outfit?: Outfit;
  /** Change this for a little bounce. */
  cheerKey?: number;
  background?: string;
}) {
  const reduceMotion = useReduceMotion();
  const pop = useSharedValue(0);
  useEffect(() => {
    if (!cheerKey || reduceMotion) return;
    pop.set(withSequence(withTiming(1, { duration: 120 }), withSpring(0, { damping: 7, stiffness: 260 })));
  }, [cheerKey, reduceMotion, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pop.get() * 0.18 }] }));
  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={labelOf(mood, outfit)}
      style={[styles.face, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }, style]}>
      <StudentPicture mood={mood} size={size} outfit={outfit} crop="head" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  feet: { transformOrigin: '50% 93%' },
  layer: { position: 'absolute', left: 0, top: 0 },
  mo: { position: 'absolute' },
  face: { overflow: 'hidden' },
});
