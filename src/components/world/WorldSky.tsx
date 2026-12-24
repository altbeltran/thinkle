import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Sparkle } from '@/components/ui/Backdrop';
import type { Light } from './light';
import type { Camera } from './useCamera';

/** How much the far sky moves with the map. Less than the islands, so it feels far away. */
const FAR = 0.12;

const STARS = [
  [0.08, 0.2, 5],
  [0.24, 0.33, 3.5],
  [0.42, 0.16, 4],
  [0.63, 0.27, 5],
  [0.9, 0.21, 4],
  [0.79, 0.44, 3],
  [0.13, 0.55, 4],
  [0.93, 0.66, 4.5],
  [0.35, 0.78, 3],
] as const;

/** The sky behind the village: a color for the time of day, the sun or moon, and stars at night. */
export function WorldSky({ light, camera }: { light: Light; camera: Camera }) {
  const { width, height } = useWindowDimensions();
  // Only the numbers go to the animation thread: the camera's gesture can't be copied there.
  const { x, y } = camera;
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() * FAR }, { translateY: y.get() * FAR }],
  }));
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="worldSky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={light.sky[0]} />
            <Stop offset="0.55" stopColor={light.sky[1]} />
            <Stop offset="1" stopColor={light.sky[2]} />
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} fill="url(#worldSky)" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, drift]}>
        <Svg width={width} height={height}>
          {light.stars
            ? STARS.map(([x, y, size]) => (
                <Sparkle key={x} x={x * width} y={y * height} size={size} color="rgba(255, 255, 255, 0.75)" />
              ))
            : null}
          <Circle cx={width * 0.56} cy={height * 0.24} r={54} fill={light.orb} opacity={0.22} />
          <Circle cx={width * 0.56} cy={height * 0.24} r={34} fill={light.orb} />
          {light.stars ? <Circle cx={width * 0.56 + 13} cy={height * 0.24 - 9} r={29} fill={light.sky[0]} /> : null}
        </Svg>
      </Animated.View>
    </View>
  );
}
