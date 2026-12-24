import { Image } from 'expo-image';
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { SparkBurst } from '@/components/ui/SparkBurst';
import type { MonsterId } from '@/monsters/catalog';
import type { Look } from '@/monsters/friends';
import { ISLET_SPOTS } from '@/monsters/village';
import { getBuilding, isOpen, withThe, type BuildingId } from '@/world/buildings';
import {
  HOME_ISLAND,
  HOME_SPOTS,
  ISLETS,
  PARK,
  spotOf,
  type IsletBuilding,
  type IsletDef,
  type Spot,
  type SpotId,
} from '@/world/map';
import type { Levels } from '@/world/upgrades';
import type { DecorationId, Placed } from '@/world/workshop';
import { LAND, buildingArt, type Art } from './art';
import { BuildingSign, FogSign, ParkSign } from './BuildingSign';
import { Creature } from './Creature';
import { DecorationDoors, DecorationPictures, PlacingSpots } from './Decorations';
import type { Light } from './light';
import { put } from './put';
import type { Camera } from './useCamera';
import { WorldSky } from './WorldSky';

const SHOW_ANYWAY_MS = 2500;
/** When one castle level clears two islands, the second waits this long, so the camera can visit both. */
export const NEXT_FOG_MS = 1900;
/** The way to the park. */
const PARK_STONES: Spot = { x: 580, y: 866 };

export interface WorldMapProps {
  camera: Camera;
  castle: number;
  levels: Levels;
  placed: Placed;
  light: Light;
  /** False with reduced motion, and while another tab is in front. */
  moving: boolean;
  /** The buildings that can grow now. */
  ready: Partial<Record<BuildingId, boolean>>;
  /** A short extra line on a building's sign. */
  details: Partial<Record<BuildingId, string>>;
  /** The islands whose fog is lifting right now, one after another. */
  clearing: readonly BuildingId[];
  /** What was just built. `n` goes up by one each time, to play it again. */
  built: { id: BuildingId; n: number };
  /** The decoration that is being given a place, or null. Buildings can't be opened meanwhile. */
  placing: DecorationId | null;
  /** The decoration that was just placed. */
  landed: DecorationId | null;
  onOpen: (id: BuildingId) => void;
  onDecoration: (id: DecorationId) => void;
  onPlace: (spot: SpotId) => void;
  onPark: () => void;
  /** The creatures who are out on the islands today. */
  creatures: Partial<Record<IsletBuilding, { id: MonsterId; look: Look }>>;
  /** The student and a companion, placed on the map by the screen. */
  children?: ReactNode;
}

/**
 * The village. Two layers move together with the camera: the pictures below, and lights, signs and
 * things to tap above, so signs stay bright when the evening tint covers the islands.
 */
export function WorldMap({
  camera,
  castle,
  levels,
  placed,
  light,
  moving,
  ready,
  details,
  clearing,
  built,
  placing,
  landed,
  onOpen,
  onDecoration,
  onPlace,
  onPark,
  creatures,
  children,
}: WorldMapProps) {
  const s = camera.scale;
  // Everything fades in together once the home island is ready, instead of popping in piece by piece.
  const shown = useSharedValue(0);
  const waiting = useRef(new Set<string>(['home', ...Object.keys(HOME_SPOTS)]));
  const loaded = (what: string) => {
    if (waiting.current.delete(what) && waiting.current.size === 0) shown.set(withTiming(1, { duration: 250 }));
  };
  useEffect(() => {
    // A picture that can't load must never keep the village hidden.
    const id = setTimeout(() => shown.set(1), SHOW_ANYWAY_MS);
    return () => clearTimeout(id);
  }, [shown]);
  // Only the numbers go to the animation thread: the camera's gesture can't be copied there.
  const { x, y } = camera;
  const slide = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
  /** The building under the finger. It squashes a little, like the buttons do. */
  const pressed = useSharedValue<BuildingId | null>(null);
  const float: Record<IsletBuilding, SharedValue<number>> = {
    sanctuary: useFloat(moving, 3400),
    hall: useFloat(moving, 4100),
    lab: useFloat(moving, 3900),
    mine: useFloat(moving, 4300),
    market: useFloat(moving, 3600),
    garden: useFloat(moving, 3700),
    workshop: useFloat(moving, 4000),
  };
  /** Letting go after sliding the map never counts as a tap. */
  const tap = (then: () => void) => {
    if (!camera.dragged.get()) then();
  };
  const open = (id: BuildingId) => tap(() => onOpen(id));
  const door = (id: BuildingId) => (
    <Door
      key={id}
      id={id}
      art={buildingArt(id, castle, levels)}
      level={id === 'castle' ? castle : id === 'academy' || id === 'mine' ? levels[id] : undefined}
      scale={s}
      lamps={light.lamps}
      pressed={pressed}
      detail={details[id]}
      ready={!!ready[id]}
      onOpen={open}
    />
  );

  const islet = (i: IsletDef) => (
    <View key={i.building}>
      <Floating by={float[i.building]}>
        <Picture art={LAND[i.art]} at={i.at} scale={s} />
        {isOpen(i.building, castle) ? (
          <Building
            id={i.building}
            art={buildingArt(i.building, castle, levels)}
            scale={s}
            pressed={pressed}
            built={built.id === i.building ? built.n : 0}
          />
        ) : null}
        {!isOpen(i.building, castle) || clearing.includes(i.building) ? (
          <Fog at={i.at} scale={s} order={clearing.indexOf(i.building)} />
        ) : null}
      </Floating>
      <Picture art={LAND.stones} at={i.stones} scale={s} flip={i.stones.flip} />
    </View>
  );

  return (
    <GestureDetector gesture={camera.gesture}>
      <View style={styles.fill} collapsable={false}>
        <WorldSky light={light} camera={camera} />

        <Animated.View
          style={[styles.layer, slide]}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <DriftingCloud art="cloud-1" at={{ x: 584, y: 92 }} scale={s} moving={moving} ms={15000} />
          <DriftingCloud art="cloud-2" at={{ x: 210, y: 300 }} scale={s} moving={moving} ms={12000} />
          <DriftingCloud art="cloud-3" at={{ x: 960, y: 420 }} scale={s} moving={moving} ms={17000} />
          {ISLETS.filter((i) => i.behind).map(islet)}
          <Picture art={LAND.home} at={HOME_ISLAND} scale={s} onLoad={() => loaded('home')} />
          {(Object.keys(HOME_SPOTS) as (keyof typeof HOME_SPOTS)[]).map((id) => (
            <Building
              key={id}
              id={id}
              art={buildingArt(id, castle, levels)}
              scale={s}
              pressed={pressed}
              built={built.id === id ? built.n : 0}
              onLoad={() => loaded(id)}
            />
          ))}
          <DecorationPictures where="home" placed={placed} scale={s} landed={landed} />
          {ISLETS.filter((i) => !i.behind).map(islet)}
          <Picture art={LAND.stones} at={PARK_STONES} scale={s} />
          <Picture art={LAND.park} at={PARK} scale={s} />
          <DecorationPictures where="park" placed={placed} scale={s} landed={landed} />
          <DriftingCloud art="cloud-3" at={{ x: 214, y: 800 }} scale={s} moving={moving} ms={14000} />
          <DriftingCloud art="cloud-1" at={{ x: 990, y: 830 }} scale={s} moving={moving} ms={19000} />
        </Animated.View>

        {light.tint ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: light.tint }]} />
        ) : null}

        <Animated.View style={[styles.layer, slide]} pointerEvents="box-none">
          {placing ? null : (
            <>
              {(Object.keys(HOME_SPOTS) as (keyof typeof HOME_SPOTS)[]).map(door)}
              <View pointerEvents="none" style={spark(spotOf(built.id), s)}>
                <SparkBurst trigger={built.n} size={300 * s} />
              </View>
            </>
          )}
          {children}
          {placing ? (
            <PlacingSpots placed={placed} placing={placing} scale={s} onPlace={(spot) => tap(() => onPlace(spot))} />
          ) : (
            <>
              {ISLETS.map((i) => (
                <Floating key={i.building} by={float[i.building]}>
                  {isOpen(i.building, castle) ? (
                    door(i.building)
                  ) : (
                    <FogDoor id={i.building} at={i.at} scale={s} onOpen={open} />
                  )}
                  {creatures[i.building] && !clearing.includes(i.building) ? (
                    <Creature {...creatures[i.building]!} at={ISLET_SPOTS[i.building]!} scale={s} moving={moving} />
                  ) : null}
                </Floating>
              ))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Your park. Decorate it with things from the Workshop."
                onPress={() => tap(onPark)}
                style={[styles.picture, put(LAND.park, PARK, s)]}>
                <View pointerEvents="none" style={[styles.sign, { top: (LAND.park.y + 92) * s }]}>
                  <ParkSign />
                </View>
              </Pressable>
              <DecorationDoors
                placed={placed}
                scale={s}
                lamps={light.lamps}
                landed={landed}
                onOpen={(id) => tap(() => onDecoration(id))}
              />
            </>
          )}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const spark = (at: Spot, s: number) =>
  ({ position: 'absolute', left: (at.x - 150) * s, top: (at.y - 220) * s, width: 300 * s, height: 300 * s }) as const;

function Picture({
  art,
  at,
  scale,
  flip,
  onLoad,
}: {
  art: Art;
  at: Spot;
  scale: number;
  flip?: boolean;
  onLoad?: () => void;
}) {
  return (
    <Image
      source={art.source}
      onLoad={onLoad}
      contentFit="fill"
      style={[styles.picture, put(art, at, scale), flip ? { transform: [{ scaleX: -1 }] } : null]}
    />
  );
}

/** A slow up and down, from -1 to 1. It rests at 0 when nothing should move. */
function useFloat(moving: boolean, duration: number) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!moving) {
      cancelAnimation(t);
      t.set(0);
      return;
    }
    const half = { duration, easing: Easing.inOut(Easing.sin) };
    t.set(withSequence(withTiming(1, { ...half, duration: duration / 2 }), withRepeat(withTiming(-1, half), -1, true)));
    return () => cancelAnimation(t);
  }, [moving, duration, t]);
  return t;
}

function Floating({ by, children }: { by: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: by.get() * 4 }] }));
  return (
    <Animated.View style={style} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}

const SIGN_HEIGHT = 34;
const SQUASH = { damping: 9, stiffness: 340, mass: 0.6 };

function Building({
  id,
  art,
  scale,
  pressed,
  built,
  onLoad,
}: {
  id: BuildingId;
  art: Art;
  scale: number;
  pressed: SharedValue<BuildingId | null>;
  built: number;
  onLoad?: () => void;
}) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (built > 0)
      pop.set(withSequence(withTiming(0.82, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 180 })));
  }, [built, pop]);
  // A spring needs a value of its own. Doing sums with withSpring() gives NaN, and iPhones then draw nothing.
  const squash = useDerivedValue(() => withSpring(pressed.get() === id ? 0.94 : 1, SQUASH));
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() * squash.get() }] }));
  return (
    <Animated.View style={[styles.picture, styles.grounded, put(art, spotOf(id), scale), style]}>
      <Image source={art.source} contentFit="fill" onLoad={onLoad} style={styles.fill} />
    </Animated.View>
  );
}

/** What you tap: the building's sign, its lit windows after dark, and an invisible area over the picture. */
function Door({
  id,
  art,
  level,
  scale,
  lamps,
  pressed,
  detail,
  ready = false,
  onOpen,
}: {
  id: BuildingId;
  art: Art;
  /** Only for buildings that can grow. */
  level?: number;
  scale: number;
  lamps: boolean;
  pressed: SharedValue<BuildingId | null>;
  detail?: string;
  ready?: boolean;
  onOpen: (id: BuildingId) => void;
}) {
  const def = getBuilding(id);
  const box = put(art, spotOf(id), scale);
  const signTop = (art.y + (id === 'castle' ? 40 : 27)) * scale;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${def.name}${level ? `, level ${level}` : ''}. ${def.purpose}.${detail ? ` ${detail}.` : ''}${ready ? ' Ready to grow.' : ''}`}
      onPressIn={() => pressed.set(id)}
      onPressOut={() => pressed.set(null)}
      onPress={() => onOpen(id)}
      // The sign hangs below the picture, and tapping it has to work too.
      style={[styles.picture, box, { height: Math.max(box.height, signTop + SIGN_HEIGHT) }]}>
      {lamps && art.night ? (
        // Never under the finger: a browser would start dragging the picture instead of the map.
        <View pointerEvents="none" style={{ height: box.height }}>
          <Image source={art.night} contentFit="fill" style={styles.fill} />
        </View>
      ) : null}
      <View pointerEvents="none" style={[styles.sign, { top: signTop }]}>
        <BuildingSign id={id} level={level} detail={detail} ready={ready} />
      </View>
    </Pressable>
  );
}

function FogDoor({
  id,
  at,
  scale,
  onOpen,
}: {
  id: BuildingId;
  at: Spot;
  scale: number;
  onOpen: (id: BuildingId) => void;
}) {
  const { name, opensAt } = getBuilding(id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`An island under the Brain Fog. Castle level ${opensAt} clears it and opens ${withThe(name)}.`}
      onPress={() => onOpen(id)}
      style={[styles.picture, styles.foggy, put(LAND.fog, at, scale)]}>
      <FogSign level={opensAt} />
    </Pressable>
  );
}

/** The gray fog over an island. It swells and fades away when the castle clears it, in its turn. -1 = it stays. */
function Fog({ at, scale, order }: { at: Spot; scale: number; order: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (order < 0) return;
    const wait = 700 + order * NEXT_FOG_MS;
    t.set(withDelay(wait, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) })));
  }, [order, t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.get(),
    transform: [{ translateY: -t.get() * 30 }, { scale: 1 + t.get() * 0.35 }],
  }));
  return (
    <Animated.View style={[styles.picture, put(LAND.fog, at, scale), style]}>
      <Image source={LAND.fog.source} contentFit="fill" style={styles.fill} />
    </Animated.View>
  );
}

function DriftingCloud({
  art,
  at,
  scale,
  moving,
  ms,
}: {
  art: 'cloud-1' | 'cloud-2' | 'cloud-3';
  at: Spot;
  scale: number;
  moving: boolean;
  ms: number;
}) {
  const t = useFloat(moving, ms);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: t.get() * 22 }] }));
  return (
    <Animated.View style={[styles.picture, put(LAND[art], at, scale), style]}>
      <Image source={LAND[art].source} contentFit="fill" style={styles.fill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  layer: { position: 'absolute', left: 0, top: 0 },
  picture: { position: 'absolute' },
  grounded: { transformOrigin: '50% 80%' },
  // Wider than the picture, so a long name never has to shrink.
  sign: { position: 'absolute', left: -40, right: -40, alignItems: 'center' },
  foggy: { alignItems: 'center', justifyContent: 'center' },
});
