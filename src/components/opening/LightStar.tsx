import Svg, { Circle, Path } from 'react-native-svg';

/** The last bit of light, on its way through the sky. */
export function LightStar({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill="#FFF3B0" opacity={0.25} />
      <Circle cx={50} cy={50} r={30} fill="#FFF3B0" opacity={0.45} />
      <Path d="M50 8 Q54 46 92 50 Q54 54 50 92 Q46 54 8 50 Q46 46 50 8 Z" fill="#FFFFFF" />
    </Svg>
  );
}
