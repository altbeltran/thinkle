import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { StudentPicture } from '@/components/Student';
import { DECORATION_ART, LAND } from '@/components/world/art';
import { lightAt } from '@/components/world/light';
import { useWardrobe } from '@/store/wardrobe';
import { LightStar } from './LightStar';
import { Sky } from './Sky';
import { useGlide } from './useGlide';

const NIGHT = lightAt(22);

/** Somewhere far away: someone looks up at the stars, and Mo's light arrives. */
export function FarAway({
  shown,
  width,
  height,
  room,
  moving,
}: {
  shown: boolean;
  width: number;
  height: number;
  room: number;
  moving: boolean;
}) {
  // Players who watch the story again see themselves. New ones are still a mystery.
  const chosen = useWardrobe((s) => s.chosen);
  const fade = useGlide(shown ? 1 : 0, { ms: 800 });
  const arrive = useGlide(shown ? 1 : 0, { ms: 1900, delay: 700 });
  const glow = useGlide(shown ? 1 : 0, { ms: 900, delay: 2300 });

  const island = Math.min(width * 0.92, room * 0.86, 460);
  const k = island / LAND['islet-3'].w;
  const ground = { x: width / 2, y: room * 0.66 };
  const student = island * 0.42;
  const star = 44;
  const land = { x: ground.x + island * 0.12, y: ground.y - student * 1.12 };

  const all = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const flying = useAnimatedStyle(() => {
    const t = moving ? arrive.get() : 1;
    return {
      opacity: Math.min(1, t * 4),
      transform: [
        { translateX: (1 - t) * -width * 0.75 },
        { translateY: (1 - t) * (1 - t) * -room * 0.6 },
        { scale: 0.5 + t * 0.6 },
      ],
    };
  });
  const lit = useAnimatedStyle(() => ({ opacity: glow.get(), transform: [{ scale: 0.8 + glow.get() * 0.2 }] }));

  const telescope = DECORATION_ART.telescope;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, all]}>
      <View style={{ width, height }}>
        <Sky id="openingFar" light={NIGHT} stars />
        <Image
          source={LAND['islet-3'].source}
          contentFit="fill"
          style={[
            styles.at,
            {
              left: ground.x - LAND['islet-3'].x * k,
              top: ground.y - LAND['islet-3'].y * k,
              width: island,
              height: LAND['islet-3'].h * k,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.at,
            {
              left: land.x - student * 0.95,
              top: ground.y - student * 1.45,
              width: student * 1.9,
              height: student * 1.9,
            },
            lit,
          ]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id="found" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFF3B0" stopOpacity={0.95} />
                <Stop offset="0.55" stopColor="#FFE08A" stopOpacity={0.4} />
                <Stop offset="1" stopColor="#FFE08A" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={50} cy={50} rx={50} ry={50} fill="url(#found)" />
          </Svg>
        </Animated.View>
        <Image
          source={telescope.source}
          contentFit="fill"
          style={[
            styles.at,
            {
              left: ground.x - island * 0.2 - telescope.x * k * 0.95,
              top: ground.y - telescope.y * k * 0.95 + island * 0.03,
              width: telescope.w * k * 0.95,
              height: telescope.h * k * 0.95,
            },
          ]}
        />
        <View style={[styles.at, { left: land.x - student / 2, top: ground.y - student * 0.86 }]}>
          <StudentPicture mood="curious" size={student} shadow="#241C54" />
        </View>
        {chosen ? (
          <Animated.View style={[styles.at, { left: land.x - student / 2, top: ground.y - student * 0.86 }, lit]}>
            <StudentPicture mood="curious" size={student} />
          </Animated.View>
        ) : null}
        <Animated.View style={[styles.at, { left: land.x - star / 2, top: land.y - star / 2 }, flying]}>
          <LightStar size={star} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ at: { position: 'absolute' } });
