import { Image } from 'expo-image';
import { ArrowLeftRight, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Bob } from '@/components/ui/Bob';
import { Bouncy } from '@/components/ui/Bouncy';
import { SparkBurst } from '@/components/ui/SparkBurst';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, palette } from '@/theme/tokens';
import { DECORATION_SPOTS, type SpotId } from '@/world/map';
import { getDecoration, spotWith, type DecorationId, type Placed } from '@/world/workshop';
import { DECORATION_ART } from './art';
import { put } from './put';

/** Decorations on the home island are drawn there, and the rest with the park. */
const onHome = (id: SpotId) => id.startsWith('home');

interface Props {
  placed: Placed;
  scale: number;
}

/** The pictures of the decorations, from back to front. The one that was just placed drops in. */
export function DecorationPictures({
  where,
  placed,
  scale,
  landed,
}: Props & { where: 'home' | 'park'; landed: DecorationId | null }) {
  return DECORATION_SPOTS.filter((s) => onHome(s.id) === (where === 'home')).map((spot) => {
    const id = placed[spot.id];
    if (!id) return null;
    const art = DECORATION_ART[id];
    return (
      <Drop key={`${spot.id} ${id}`} from={landed === id} style={put(art, spot, scale)}>
        <Image source={art.source} contentFit="fill" style={styles.fill} />
      </Drop>
    );
  });
}

/** What you tap: a decoration opens in the Workshop, where it can move or be put away. */
export function DecorationDoors({
  placed,
  scale,
  lamps,
  landed,
  onOpen,
}: Props & { lamps: boolean; landed: DecorationId | null; onOpen: (id: DecorationId) => void }) {
  return DECORATION_SPOTS.map((spot) => {
    const id = placed[spot.id];
    if (!id) return null;
    const art = DECORATION_ART[id];
    return (
      <Pressable
        key={`${spot.id} ${id}`}
        accessibilityRole="button"
        accessibilityLabel={getDecoration(id).name}
        accessibilityHint="Move it or put it away"
        onPress={() => onOpen(id)}
        style={[styles.picture, put(art, spot, scale)]}>
        {lamps && art.night ? (
          // Never under the finger: a browser would start dragging the picture instead of the map.
          <View pointerEvents="none" style={styles.fill}>
            <Image source={art.night} contentFit="fill" style={styles.fill} />
          </View>
        ) : null}
        {landed === id ? <SparkBurst trigger={1} size={130 * scale} /> : null}
      </Pressable>
    );
  });
}

/** While a decoration is being placed, every spot shows a button to put it there. */
export function PlacingSpots({
  placed,
  placing,
  scale,
  onPlace,
}: Props & { placing: DecorationId; onPlace: (spot: SpotId) => void }) {
  const from = spotWith(placing, placed);
  const narrow = scale < 0.8;
  return DECORATION_SPOTS.map((spot, i) => {
    if (spot.id === from) return null;
    const there = placed[spot.id];
    const Icon = there ? ArrowLeftRight : Plus;
    // On a full spot the button is smaller and lower, so you can still see what stands there.
    // On narrow phones the spots are close together, so all of them are smaller.
    const size = there ? 36 : narrow ? 40 : 48;
    const down = there && !narrow ? 12 : 0;
    return (
      <View key={spot.id} style={[styles.spot, { left: spot.x * scale - 24, top: spot.y * scale - 24 + down }]}>
        <Bob>
          <Bouncy
            scaleTo={0.88}
            accessibilityRole="button"
            accessibilityLabel={`Place ${i + 1}${there ? `, where the ${getDecoration(there).name} is` : ', empty'}`}
            onPress={() => onPlace(spot.id)}
            hitSlop={(48 - size) / 2}
            style={[styles.here, { width: size, height: size }, there ? styles.taken : null]}>
            <Icon size={there ? 19 : 24} color={there ? colors.text : '#FFFFFF'} strokeWidth={3.4} />
          </Bouncy>
        </Bob>
      </View>
    );
  });
}

function Drop({ from, style, children }: { from: boolean; style: ReturnType<typeof put>; children: React.ReactNode }) {
  const still = useReduceMotion() || !from;
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) t.set(withSpring(1, { damping: 9, stiffness: 190 }));
  }, [still, t]);
  const drop = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - t.get()) * -60 }, { scale: 0.7 + t.get() * 0.3 }],
  }));
  return <Animated.View style={[styles.picture, styles.grounded, style, drop]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  picture: { position: 'absolute' },
  grounded: { transformOrigin: '50% 82%' },
  spot: { position: 'absolute', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  here: {
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: colors.primary,
  },
  taken: { backgroundColor: palette.sunshine.base },
});
