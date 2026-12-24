import { Image } from 'expo-image';
import { KeyRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { Mo } from '@/components/Mo';
import { Monster } from '@/components/story/Monster';
import { MONSTER_ART } from '@/components/story/monsterArt';
import { LAND, buildingArt, type Art } from '@/components/world/art';
import { lightAt } from '@/components/world/light';
import { put } from '@/components/world/put';
import { useReduceMotion } from '@/hooks/useMotion';
import { getMonster, type MonsterId } from '@/monsters/catalog';
import { KEY_LANDS } from '@/story/goal';
import type { OpeningScene } from '@/story/opening';
import { palette } from '@/theme/tokens';
import { HOME_ISLAND, HOME_SPOTS, ISLETS, MAP, type IsletDef, type Spot } from '@/world/map';
import { FarAway } from './FarAway';
import { LightStar } from './LightStar';
import { Sky } from './Sky';
import { useGlide } from './useGlide';

/** Where the camera looks and how the world is, in each scene. The story is told by moving between these. */
interface Shot {
  look: Spot;
  zoom: number;
  /** 0 = a bright day, 1 = deep night. */
  dark: number;
  /** How much of the fog has rolled in. */
  fog: number;
  /** How far the Brain Fog has risen behind the islands. */
  muddle: number;
}
const SHOTS: Record<OpeningScene, Shot> = {
  bright: { look: { x: 580, y: 408 }, zoom: 0.92, dark: 0, fog: 0, muddle: 0 },
  friends: { look: { x: 580, y: 478 }, zoom: 1.4, dark: 0, fog: 0, muddle: 0 },
  fog: { look: { x: 580, y: 470 }, zoom: 1.12, dark: 0.6, fog: 1, muddle: 0 },
  muddle: { look: { x: 580, y: 300 }, zoom: 0.86, dark: 0.8, fog: 1, muddle: 1 },
  keys: { look: { x: 580, y: 322 }, zoom: 1, dark: 0.9, fog: 1, muddle: 0.86 },
  call: { look: { x: 580, y: 500 }, zoom: 1.75, dark: 1, fog: 1, muddle: 0 },
  light: { look: { x: 580, y: 430 }, zoom: 1.35, dark: 1, fog: 1, muddle: 0 },
  you: { look: { x: 580, y: 300 }, zoom: 1.1, dark: 1, fog: 1, muddle: 0 },
};
const ORDER = Object.keys(SHOTS) as OpeningScene[];
const reached = (scene: OpeningScene, since: OpeningScene) => ORDER.indexOf(scene) >= ORDER.indexOf(since);

const GRAND = { academy: 4, mine: 3 };
const SMALL = { academy: 1, mine: 1 };
const DAY = lightAt(12);
const NIGHT = lightAt(22);
const MO_SPOT: Spot = { x: 580, y: 548 };

const FOLK: readonly { id: MonsterId; at: Spot }[] = [
  { id: 'echo', at: { x: 502, y: 534 } },
  { id: 'splash', at: { x: 658, y: 534 } },
  { id: 'smudge', at: { x: 530, y: 572 } },
  { id: 'tally', at: { x: 632, y: 572 } },
];

/** From the back to the front. side: the way it comes from. */
const FOG: readonly { at: Spot; side: 1 | -1; size: number }[] = [
  { at: { x: 454, y: 214 }, side: -1, size: 1.05 },
  { at: { x: 708, y: 210 }, side: 1, size: 1.05 },
  { at: { x: 334, y: 356 }, side: -1, size: 1.1 },
  { at: { x: 826, y: 356 }, side: 1, size: 1.1 },
  { at: { x: 330, y: 560 }, side: -1, size: 1.2 },
  { at: { x: 830, y: 560 }, side: 1, size: 1.2 },
  { at: { x: 436, y: 776 }, side: -1, size: 1.15 },
  { at: { x: 724, y: 782 }, side: 1, size: 1.15 },
];

/** Where the four keys fly to when the Brain Fog takes them. */
const KEYS_AT: readonly Spot[] = [
  { x: 420, y: 344 },
  { x: 420, y: 252 },
  { x: 740, y: 252 },
  { x: 740, y: 344 },
];

export interface OpeningStageProps {
  scene: OpeningScene;
  width: number;
  height: number;
  /** The part at the bottom that is behind the words. */
  covered: number;
}

/** The moving picture behind the opening story. Only decoration: the words tell everything. */
export function OpeningStage({ scene, width, height, covered }: OpeningStageProps) {
  const reduceMotion = useReduceMotion();
  const moving = !reduceMotion;
  const shot = SHOTS[scene];
  const room = height - covered;
  const s = Math.min(Math.max(Math.min(width / 470, room / 400), 0.5), 1.7);

  const x = useGlide(shot.look.x);
  const y = useGlide(shot.look.y, { ms: 1400 });
  // The story starts far away and comes closer.
  const zoom = useGlide(shot.zoom, { ms: scene === 'bright' ? 3200 : 1400, from: 0.72 });
  const dark = useGlide(shot.dark, { ms: 1600 });
  const fog = useGlide(shot.fog, { ms: 2200 });
  const muddle = useGlide(shot.muddle, { ms: scene === 'muddle' ? 1500 : 900 });
  const small = useGlide(reached(scene, 'keys') ? 1 : 0, { ms: 700, delay: 350 });

  const shake = useSharedValue(0);
  useEffect(() => {
    if (scene !== 'muddle' || reduceMotion) return;
    shake.set(withDelay(700, withSequence(withTiming(1, { duration: 60 }), withTiming(0, { duration: 700 }))));
  }, [scene, reduceMotion, shake]);

  const camera = useAnimatedStyle(() => {
    const z = zoom.get();
    const quake = shake.get();
    return {
      transform: [
        { translateX: width / 2 - x.get() * s * z + Math.sin(quake * 40) * quake * 9 },
        { translateY: room * 0.54 - y.get() * s * z },
        { scale: z },
      ],
    };
  });
  const day = useAnimatedStyle(() => ({ opacity: 1 - dark.get() }));
  const shade = useAnimatedStyle(() => ({ opacity: dark.get() * 0.5 }));
  const lamps = useAnimatedStyle(() => ({ opacity: Math.min(1, dark.get() * 1.4) * (1 - small.get()) }));
  const grand = useAnimatedStyle(() => ({
    opacity: 1 - small.get(),
    transform: [{ scaleY: 1 - small.get() * 0.35 }],
  }));
  const little = useAnimatedStyle(() => ({ opacity: small.get() }));

  const castle = buildingArt('castle', 5, GRAND);
  /** Where the castle's roof is while the Brain Fog looks over it. */
  const roof = room * 0.54 + (HOME_SPOTS.castle.y - castle.y - SHOTS.muddle.look.y) * s * SHOTS.muddle.zoom;
  // The crown stays on the screen, and the eyes look over the castle.
  const giant = Math.min(width * 1.08, (roof - 8) / 0.52, 620);
  const giantBox = { left: (width - giant) / 2, top: roof - giant * 0.78, width: giant, height: giant };
  const giantMotion = useFogMotion(muddle, giant, moving);
  const world = [styles.world, { width: MAP.width * s, height: MAP.height * s }, camera];

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.clip]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Sky id="openingNight" light={NIGHT} stars />
      <Animated.View style={[StyleSheet.absoluteFill, day]}>
        <Sky id="openingDay" light={DAY} />
      </Animated.View>

      <Animated.View style={world}>
        <Glow at={{ x: 580, y: 330 }} size={420} scale={s} color="#FFF3B0" beating={moving && scene === 'bright'}>
          {day}
        </Glow>
        {ISLETS.filter((i) => i.behind).map((i) => (
          <Islet key={i.building} islet={i} scale={s} />
        ))}
        {FOG.slice(0, 2).map((f, i) => (
          <FogBank key={i} {...f} order={i} fog={fog} scale={s} moving={moving} />
        ))}
      </Animated.View>

      {/* Not met yet: a giant shape that rises behind the castle. */}
      <Animated.View style={[styles.picture, giantBox, giantMotion]}>
        <Image source={MONSTER_ART.muddle.muddled} tintColor="#8377CC" contentFit="contain" style={styles.fill} />
      </Animated.View>

      <Animated.View style={world}>
        {FOG.slice(2, 4).map((f, i) => (
          <FogBank key={i} {...f} order={i + 1} fog={fog} scale={s} moving={moving} />
        ))}
        <Picture art={LAND.home} at={HOME_ISLAND} scale={s} />
        {(['academy', 'castle', 'arena'] as const).map((id) => (
          <View key={id}>
            <Animated.View style={[styles.grounded, put(buildingArt(id, 5, GRAND), HOME_SPOTS[id], s), grand]}>
              <Image source={buildingArt(id, 5, GRAND).source} contentFit="fill" style={styles.fill} />
            </Animated.View>
            <Animated.View style={[styles.grounded, put(buildingArt(id, 1, SMALL), HOME_SPOTS[id], s), little]}>
              <Image source={buildingArt(id, 1, SMALL).source} contentFit="fill" style={styles.fill} />
            </Animated.View>
          </View>
        ))}
        {FOLK.map((f, i) => (
          <Folk key={f.id} {...f} order={i} scene={scene} scale={s} moving={moving} />
        ))}
        {ISLETS.filter((i) => !i.behind).map((i) => (
          <Islet key={i.building} islet={i} scale={s} />
        ))}
        {FOG.slice(4).map((f, i) => (
          <FogBank key={i} {...f} order={i + 2} fog={fog} scale={s} moving={moving} />
        ))}
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#1A1450' }, shade]} />

      {/* What stays bright in the dark. */}
      <Animated.View style={[styles.picture, giantBox, giantMotion]}>
        <FogEyes moving={moving} />
      </Animated.View>
      <Animated.View style={world}>
        <Animated.View style={[styles.grounded, put(castle, HOME_SPOTS.castle, s), lamps]}>
          <Image source={castle.night} contentFit="fill" style={styles.fill} />
        </Animated.View>
        {scene === 'keys' ? <Keys scale={s} moving={moving} /> : null}
        <LastLight scene={scene} scale={s} moving={moving} />
      </Animated.View>

      <FarAway shown={scene === 'you'} width={width} height={height} room={room} moving={moving} />
    </View>
  );
}

function Picture({ art, at, scale, flip }: { art: Art; at: Spot; scale: number; flip?: boolean }) {
  return (
    <Image
      source={art.source}
      contentFit="fill"
      style={[styles.picture, put(art, at, scale), flip ? { transform: [{ scaleX: -1 }] } : null]}
    />
  );
}

/** A small island with its building, and the stones that lead there. */
function Islet({ islet, scale }: { islet: IsletDef; scale: number }) {
  return (
    <>
      <Picture art={LAND[islet.art]} at={islet.at} scale={scale} />
      <Picture art={buildingArt(islet.building, 5, GRAND)} at={islet.at} scale={scale} />
      <Picture art={LAND.stones} at={islet.stones} scale={scale} flip={islet.stones.flip} />
    </>
  );
}

/** A soft light behind something. */
function Glow({
  at,
  size,
  scale,
  color,
  beating,
  children: fade,
}: {
  at: Spot;
  size: number;
  scale: number;
  color: string;
  beating: boolean;
  /** The style that fades it with the day. */
  children: ReturnType<typeof useAnimatedStyle>;
}) {
  const beat = useBeat(beating, 1500);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: 0.92 + beat.get() * 0.16 }] }));
  const id = `glow-${color.slice(1)}`;
  return (
    <Animated.View
      style={[
        styles.picture,
        { left: (at.x - size / 2) * scale, top: (at.y - size / 2) * scale, width: size * scale, height: size * scale },
        fade,
      ]}>
      <Animated.View style={[styles.fill, pulse]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={0.95} />
              <Stop offset="0.5" stopColor={color} stopOpacity={0.4} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** Goes from 0 to 1 and back, over and over. It rests at 0.5 when nothing should move. */
function useBeat(on: boolean, half: number) {
  const t = useSharedValue(0.5);
  useEffect(() => {
    if (!on) {
      cancelAnimation(t);
      t.set(0.5);
      return;
    }
    t.set(withRepeat(withTiming(1, { duration: half, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [on, half, t]);
  return t;
}

/** One creature on the lawn: it hops about while the world is bright, and turns gray when the fog reaches it. */
function Folk({
  id,
  at,
  order,
  scene,
  scale,
  moving,
}: {
  id: MonsterId;
  at: Spot;
  order: number;
  scene: OpeningScene;
  scale: number;
  moving: boolean;
}) {
  const [hops, setHops] = useState(0);
  // The fog reaches them one after another.
  const [gray, setGray] = useState(false);
  const lost = reached(scene, 'fog');
  useEffect(() => {
    const wait = setTimeout(() => setGray(lost), moving && lost && scene === 'fog' ? 1100 + order * 320 : 0);
    return () => clearTimeout(wait);
  }, [lost, scene, order, moving]);
  useEffect(() => {
    if (lost || !moving) return;
    let again: ReturnType<typeof setInterval> | undefined;
    const first = setTimeout(
      () => {
        setHops((n) => n + 1);
        again = setInterval(() => setHops((n) => n + 1), 1900);
      },
      500 + order * 330,
    );
    return () => {
      clearTimeout(first);
      clearInterval(again);
    };
  }, [lost, moving, order]);
  const size = 76 * scale;
  return (
    <View style={[styles.picture, { left: at.x * scale - size / 2, top: at.y * scale - size * 0.93 }]}>
      <Monster
        monster={getMonster(id)}
        mood={gray ? 'muddled' : 'freed'}
        size={size}
        animated={moving}
        hopKey={hops}
        hitKey={gray ? 1 : 0}
        ambience={gray}
      />
    </View>
  );
}

/** A cloud of the Brain Fog that rolls in from one side and stays. */
function FogBank({
  at,
  side,
  size,
  order,
  fog,
  scale,
  moving,
}: {
  at: Spot;
  side: 1 | -1;
  size: number;
  order: number;
  fog: SharedValue<number>;
  scale: number;
  moving: boolean;
}) {
  const drift = useBeat(moving, 3000 + order * 420);
  const style = useAnimatedStyle(() => {
    const here = Math.min(Math.max((fog.get() - order * 0.05) / 0.7, 0), 1);
    return {
      opacity: here,
      transform: [
        { translateX: (side * (1 - here) * 340 + (drift.get() - 0.5) * 18) * scale },
        { scale: size * (0.8 + here * 0.2) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.picture, put(LAND.fog, at, scale), style]}>
      <Image source={LAND.fog.source} contentFit="fill" style={styles.fill} />
    </Animated.View>
  );
}

/** How the Brain Fog moves: up from behind the castle, then a slow sway. His body and his eyes share it. */
function useFogMotion(rise: SharedValue<number>, size: number, moving: boolean) {
  const sway = useBeat(moving, 2100);
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, rise.get() * 2.5),
    transform: [
      { translateY: (1 - rise.get()) * size * 0.75 + sway.get() * 10 },
      { rotate: `${(sway.get() - 0.5) * 3}deg` },
    ],
  }));
}

/** The eyes are drawn above the dark, so they glow. */
function FogEyes({ moving }: { moving: boolean }) {
  const blink = useSharedValue(1);
  useEffect(() => {
    if (!moving) return;
    blink.set(
      withRepeat(
        withDelay(2300, withSequence(withTiming(0.05, { duration: 90 }), withTiming(1, { duration: 130 }))),
        -1,
      ),
    );
    return () => cancelAnimation(blink);
  }, [moving, blink]);
  const eyes = useAnimatedStyle(() => ({ opacity: blink.get() }));
  return (
    <Animated.View style={[styles.fill, eyes]}>
      <Svg width="100%" height="100%" viewBox="0 0 360 360">
        <Path d="M118 210 Q142 232 164 230 Q158 252 140 250 Q121 246 118 210 Z" fill="#FFE08A" />
        <Path d="M242 210 Q218 232 196 230 Q202 252 220 250 Q239 246 242 210 Z" fill="#FFE08A" />
        <Path d="M164 186 Q180 194 196 186 Q194 206 180 206 Q166 206 164 186 Z" fill="#FFE08A" />
        <Path d="M152 276 Q180 262 208 276" stroke="#FFE08A" strokeWidth={5} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** The four castle keys, torn out of the castle one by one. */
function Keys({ scale, moving }: { scale: number; moving: boolean }) {
  return KEY_LANDS.map((land, i) => (
    <FlyingKey key={land.id} to={KEYS_AT[i]} color={palette[land.hue].base} order={i} scale={scale} moving={moving} />
  ));
}

function FlyingKey({
  to,
  color,
  order,
  scale,
  moving,
}: {
  to: Spot;
  color: string;
  order: number;
  scale: number;
  moving: boolean;
}) {
  const from = { x: 580, y: 350 };
  const out = useGlide(1, { ms: 900, delay: 500 + order * 170, from: 0 });
  const bob = useBeat(moving, 900 + order * 130);
  const style = useAnimatedStyle(() => {
    const t = out.get();
    return {
      opacity: Math.min(1, t * 3),
      transform: [
        { translateX: (t - 1) * (to.x - from.x) * scale },
        { translateY: ((t - 1) * (to.y - from.y) - Math.sin(t * Math.PI) * 46 + bob.get() * 7) * scale },
        { rotate: `${(1 - t) * -200}deg` },
        { scale: 0.5 + t * 0.5 },
      ],
    };
  });
  const size = 46 * scale;
  return (
    <Animated.View
      style={[
        styles.key,
        {
          left: to.x * scale - size / 2,
          top: to.y * scale - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}>
      <KeyRound size={size * 0.55} color="#303047" strokeWidth={2.6} />
    </Animated.View>
  );
}

/** Mo, and the last bit of light: first held close, then sent into the sky. */
function LastLight({ scene, scale, moving }: { scene: OpeningScene; scale: number; moving: boolean }) {
  const holding = scene === 'call' || scene === 'light';
  const sent = reached(scene, 'light');
  const size = 78 * scale;
  const glow = useGlide(holding ? 1 : 0, { ms: 700 });
  const up = useGlide(sent ? 1 : 0, { ms: 1700, delay: 450 });
  const beat = useBeat(moving, 700);
  const halo = useAnimatedStyle(() => ({ opacity: glow.get() * (1 - up.get() * 0.75) }));
  const star = useAnimatedStyle(() => ({
    opacity: glow.get(),
    transform: [
      // Without movement the light waits right above Mo.
      { translateY: (moving ? -up.get() * up.get() * 620 : -up.get() * 60) * scale + beat.get() * -5 },
      { scale: 0.85 + beat.get() * 0.2 + up.get() * 0.25 },
    ],
  }));
  const tail = useAnimatedStyle(() => ({
    opacity: up.get() * (1 - up.get()) * 4,
    transform: [{ scaleY: 0.1 + up.get() * 0.9 }],
  }));
  const starSize = 46 * scale;
  return (
    <>
      <Glow at={{ x: MO_SPOT.x, y: MO_SPOT.y - 46 }} size={210} scale={scale} color="#FFE9A8" beating={moving}>
        {halo}
      </Glow>
      <View style={[styles.picture, { left: MO_SPOT.x * scale - size / 2, top: MO_SPOT.y * scale - size * 0.95 }]}>
        <Mo
          mood={scene === 'light' ? 'excited' : reached(scene, 'fog') ? 'curious' : 'happy'}
          size={size}
          animated={moving}
        />
      </View>
      <Animated.View
        style={[
          styles.picture,
          { left: MO_SPOT.x * scale - starSize / 2, top: (MO_SPOT.y - 106) * scale, width: starSize, height: starSize },
          star,
        ]}>
        {moving ? (
          <Animated.View style={[styles.tail, { top: starSize * 0.6, height: 190 * scale }, tail]}>
            <Svg width="100%" height="100%" viewBox="0 0 20 100" preserveAspectRatio="none">
              <Path d="M4 0 H16 L10 100 Z" fill="#FFF3B0" opacity={0.7} />
            </Svg>
          </Animated.View>
        ) : null}
        <LightStar size={starSize} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  world: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left' },
  picture: { position: 'absolute' },
  // Things that shrink do it towards the ground they stand on.
  grounded: { position: 'absolute', transformOrigin: 'bottom' },
  fill: { width: '100%', height: '100%' },
  key: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  tail: { position: 'absolute', left: '32%', width: '36%', transformOrigin: 'top' },
});
