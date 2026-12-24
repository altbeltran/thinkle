import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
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
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';
import type { MonsterDef } from '@/monsters/catalog';
import type { Look } from '@/monsters/friends';
import { MONSTER_ART } from './monsterArt';

/** muddled = grumpy and gray, hit = just took a hit, freed = the fog is gone and they're happy. */
export type MonsterMood = 'muddled' | 'hit' | 'freed';

/** Someone you haven't met yet: only their shape. */
const SHADOW = '#8A84AD';

export interface MonsterProps {
  monster: MonsterDef;
  mood?: MonsterMood;
  size?: number;
  /** How much it has grown. */
  look?: Look;
  /** Shows only the outline. */
  unknown?: boolean;
  /** Change this to play a quick hit shake. */
  hitKey?: number;
  /** Change this to play a quick lunge at the player. */
  attackKey?: number;
  /** Change this to play a happy hop. */
  hopKey?: number;
  animated?: boolean;
  /** Always happy (duel rivals are friends, even when they take a hit). */
  friendly?: boolean;
  /** Fog around a foggy creature and sparkles around a happy one. */
  ambience?: boolean;
}

/** A creature. It breathes, shakes when hit, lunges when it attacks and hops when it's happy. */
export function Monster({
  monster,
  mood = 'muddled',
  size = 140,
  look = 1,
  unknown = false,
  hitKey = 0,
  attackKey = 0,
  hopKey = 0,
  animated = true,
  friendly = false,
  ambience = true,
}: MonsterProps) {
  const reduceMotion = useReduceMotion();
  const breath = useSharedValue(0);
  const shake = useSharedValue(0);
  const lunge = useSharedValue(0);
  const hop = useSharedValue(0);
  const freed = mood === 'freed';

  useEffect(() => {
    if (!animated || reduceMotion) {
      cancelAnimation(breath);
      breath.set(0);
      return;
    }
    const half = { duration: freed ? 700 : 1100, easing: Easing.inOut(Easing.quad) };
    breath.set(withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1));
    return () => cancelAnimation(breath);
  }, [animated, reduceMotion, freed, breath]);

  useEffect(() => {
    if (!hitKey || reduceMotion) return;
    shake.set(
      withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 70 }),
        withTiming(-5, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      ),
    );
  }, [hitKey, reduceMotion, shake]);

  useEffect(() => {
    if (!attackKey || reduceMotion) return;
    lunge.set(
      withSequence(withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 240 })),
    );
  }, [attackKey, reduceMotion, lunge]);

  useEffect(() => {
    if (!hopKey || reduceMotion) return;
    hop.set(
      withSequence(
        withTiming(-0.12, { duration: 90 }),
        withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 260, mass: 0.7 }),
      ),
    );
  }, [hopKey, reduceMotion, hop]);

  // It breathes from its feet, so it stands on the ground instead of floating.
  const lift = size * 0.17;
  const by = freed ? 0.045 : 0.025;
  const style = useAnimatedStyle(() => {
    const up = breath.get();
    const h = hop.get();
    return {
      transform: [
        { translateX: shake.get() + lunge.get() * 10 },
        { translateY: -Math.max(0, h) * lift },
        { rotate: `${shake.get() * 0.6}deg` },
        { scale: 1 + lunge.get() * 0.12 },
        { scaleY: 1 + up * by + h * 0.12 },
        { scaleX: 1 - up * by * 0.6 - h * 0.08 },
      ],
    };
  });

  const { looks, muddled } = MONSTER_ART[monster.id];
  const happy = freed || friendly || muddled === undefined;
  const label = unknown
    ? 'Someone you haven’t met yet'
    : friendly
      ? `${monster.name}${mood === 'hit' ? ', taking a hit' : ''}`
      : freed
        ? `${monster.name}, happy and free of the Brain Fog`
        : `${monster.name}, grumpy and foggy`;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Ellipse cx={100} cy={185} rx={58} ry={8} fill="#2B2350" opacity={0.13} />
      </Svg>
      <Animated.View style={[styles.feet, { width: size, height: size }, style]}>
        <Image
          source={happy ? looks[look - 1] : muddled}
          tintColor={unknown ? SHADOW : undefined}
          style={{ width: size, height: size }}
          contentFit="contain"
          accessible={false}
        />
        {ambience || mood === 'hit' ? (
          <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill} pointerEvents="none">
            {ambience ? happy && !unknown ? <Sparkles /> : <Fog /> : null}
            {mood === 'hit' ? (
              <Path
                d="M160 22 Q178 46 160 58 Q142 46 160 22 Z"
                fill="#9BD3FF"
                stroke="#4A90C8"
                strokeWidth={4}
                strokeLinejoin="round"
              />
            ) : null}
          </Svg>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** A small bumpy cloud. */
function puff(cx: number, cy: number, rx: number, ry: number): string {
  const step = Math.PI / 3;
  const at = (a: number, k = 1) =>
    `${(cx + rx * k * Math.cos(a)).toFixed(1)} ${(cy + ry * k * Math.sin(a)).toFixed(1)}`;
  const turns = [0, 1, 2, 3, 4, 5].map((i) => `Q${at((i + 0.5) * step, 1.3)} ${at((i + 1) * step)}`);
  return `M${at(0)} ${turns.join(' ')} Z`;
}

const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;

/** Little gray fog puffs around a foggy creature. */
function Fog() {
  return (
    <G opacity={0.55}>
      <Path d={puff(26, 58, 18, 10)} fill="#B9B6CC" />
      <Path d={puff(178, 72, 16, 9)} fill="#B9B6CC" />
      <Path d={puff(176, 166, 18, 9)} fill="#C9C6D9" />
      <Path d={puff(22, 150, 14, 8)} fill="#C9C6D9" />
    </G>
  );
}

function Sparkles() {
  return (
    <G>
      <Path d={star(20, 48, 11)} fill="#FCD34D" />
      <Path d={star(184, 60, 9)} fill="#6EE7B7" />
      <Path d={star(184, 158, 8)} fill="#60A5FA" />
      <Path d={star(16, 144, 8)} fill="#FB7185" />
    </G>
  );
}

const styles = StyleSheet.create({
  feet: { transformOrigin: '50% 93%' },
});
