import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Sparkle } from '@/components/ui/Backdrop';
import type { Light } from '@/components/world/light';

const STARS = [
  [0.08, 0.12, 5],
  [0.22, 0.3, 3.5],
  [0.38, 0.09, 4],
  [0.55, 0.2, 3],
  [0.68, 0.07, 5],
  [0.9, 0.16, 4],
  [0.8, 0.34, 3],
  [0.12, 0.48, 4],
  [0.95, 0.46, 4.5],
  [0.3, 0.6, 3],
  [0.62, 0.52, 3.5],
] as const;

/** A whole sky in the village's own colors. `id` keeps two skies on one screen apart. */
export function Sky({ id, light, stars = false }: { id: string; light: Light; stars?: boolean }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={light.sky[0]} />
            <Stop offset="0.55" stopColor={light.sky[1]} />
            <Stop offset="1" stopColor={light.sky[2]} />
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} fill={`url(#${id})`} />
      </Svg>
      {stars ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {STARS.map(([x, y, size]) => (
            <Sparkle key={x} x={x * width} y={y * height} size={size} color="rgba(255, 255, 255, 0.8)" />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
