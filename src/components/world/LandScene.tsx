import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { palette, type Hue } from '@/theme/tokens';
import { Sparkle } from '../ui/Backdrop';
import { Cloud } from './Cloud';

/** The landmark that gives each land its own look, drawn in the top part of a 360 × 420 picture. */
const LANDMARKS: Record<string, ReactNode> = {
  meadow: (
    <G>
      <G fill="none" strokeWidth={11} opacity={0.75}>
        <Path d="M20 190 A130 130 0 0 1 280 190" stroke="#FB7185" />
        <Path d="M31 190 A119 119 0 0 1 269 190" stroke="#FCD34D" />
        <Path d="M42 190 A108 108 0 0 1 258 190" stroke="#6EE7B7" />
        <Path d="M53 190 A97 97 0 0 1 247 190" stroke="#60A5FA" />
      </G>
    </G>
  ),
  falls: (
    <G>
      <Path d="M0 60 H86 Q96 60 96 72 V230 H0 Z" fill="#9DBBE8" />
      <Path d="M190 90 H360 V230 H190 Z" fill="#9DBBE8" />
      <Path d="M86 78 H196 V240 H86 Z" fill="#BFE3FF" />
      <Path
        d="M104 82 V232 M124 82 V232 M144 82 V232 M164 82 V232 M182 82 V232"
        stroke="#FFFFFF"
        strokeWidth={5}
        strokeDasharray="26 14"
        strokeLinecap="round"
      />
      <Ellipse cx={141} cy={236} rx={86} ry={16} fill="#E7F6FF" />
    </G>
  ),
  caves: (
    <G>
      <Path
        d="M0 0 H360 V60 L330 128 L306 56 L276 98 L250 48 L214 74 L186 40 L150 84 L122 44 L92 104 L64 52 L34 140 L0 70 Z"
        fill="#6FAF9A"
      />
      <Path d="M40 236 L56 178 L72 236 Z M66 236 L78 200 L92 236 Z" fill="#A78BFA" />
      <Path d="M292 232 L306 186 L322 232 Z M316 232 L330 204 L344 232 Z" fill="#60A5FA" />
      <Path d="M56 178 L58 236 M306 186 L308 232" stroke="#FFFFFF" strokeWidth={3} opacity={0.6} />
    </G>
  ),
  peaks: (
    <G>
      <Path d="M-20 240 L86 74 L190 240 Z" fill="#B9A7D8" />
      <Path d="M86 74 L60 114 L76 108 L88 122 L100 108 L112 116 Z" fill="#FFFFFF" />
      <Path d="M150 240 L268 50 L390 240 Z" fill="#CDBCE6" />
      <Path d="M268 50 L238 98 L256 92 L268 108 L284 92 L298 98 Z" fill="#FFFFFF" />
      <Sparkle x={34} y={50} size={9} color="#FCD34D" />
      <Sparkle x={172} y={54} size={7} color="#FCD34D" />
      <Sparkle x={334} y={42} size={8} color="#FCD34D" />
    </G>
  ),
  castle: (
    <G fill="#B79ADB">
      <Path d="M96 236 V120 H112 V106 H128 V120 H232 V106 H248 V120 H264 V236 Z" />
      <Path d="M62 236 V92 H104 V236 Z M256 236 V92 H298 V236 Z M154 122 V64 H206 V122 Z" />
      <Path d="M54 94 L83 46 L112 94 Z M248 94 L277 46 L306 94 Z M146 66 L180 16 L214 66 Z" fill="#7E22CE" />
      <Path d="M162 236 V188 Q180 164 198 188 V236 Z" fill="#6B4A94" />
      <Rect x={76} y={118} width={14} height={22} rx={7} fill="#FCD34D" />
      <Rect x={270} y={118} width={14} height={22} rx={7} fill="#FCD34D" />
      <Rect x={173} y={82} width={14} height={22} rx={7} fill="#FCD34D" />
    </G>
  ),
  fiesta: (
    <G>
      <Path d="M-4 34 Q90 82 180 46 Q270 14 364 58" stroke="#92400E" strokeWidth={2.5} fill="none" />
      {[
        [18, 45, '#FB7185'],
        [58, 58, '#60A5FA'],
        [98, 62, '#6EE7B7'],
        [138, 57, '#C084FC'],
        [178, 47, '#FB7185'],
        [218, 35, '#60A5FA'],
        [258, 31, '#6EE7B7'],
        [298, 36, '#C084FC'],
        [334, 47, '#FB7185'],
      ].map(([x, y, c]) => (
        <Path key={x} d={`M${Number(x) - 11} ${y} H${Number(x) + 11} L${x} ${Number(y) + 24} Z`} fill={String(c)} />
      ))}
      <Rect x={36} y={158} width={84} height={76} rx={6} fill="#FFF1E3" />
      <Path d="M26 162 L78 122 L130 162 Z" fill="#C2410C" />
      <Rect x={68} y={192} width={22} height={42} rx={4} fill="#B98262" />
      <Rect x={244} y={150} width={92} height={84} rx={6} fill="#E7F1FF" />
      <Path d="M234 154 L290 110 L346 154 Z" fill="#1D4ED8" />
      <Rect x={258} y={176} width={24} height={24} rx={4} fill="#FCD34D" />
      <Rect x={298} y={176} width={24} height={24} rx={4} fill="#FCD34D" />
    </G>
  ),
  lantern: (
    <G>
      <Circle cx={282} cy={72} r={34} fill="#FFF3C4" />
      <Path d="M0 196 Q30 182 60 196 T120 196 T180 196 T240 196 T300 196 T360 196 V260 H0 Z" fill="#8FB9F5" />
      <Path
        d="M0 214 Q30 202 60 214 T120 214 T180 214 T240 214 T300 214 T360 214"
        stroke="#FFFFFF"
        strokeWidth={3}
        fill="none"
        opacity={0.7}
      />
      {[
        [48, 74, '#FB7185'],
        [122, 50, '#FCD34D'],
        [192, 96, '#6EE7B7'],
      ].map(([x, y, c]) => (
        <G key={x}>
          <Path d={`M${x} 0 V${Number(y) - 22}`} stroke="#92400E" strokeWidth={2} />
          <Circle cx={Number(x)} cy={Number(y)} r={24} fill={String(c)} opacity={0.3} />
          <Path
            d={star(Number(x), Number(y), 21, 9)}
            fill={String(c)}
            stroke="#FFFFFF"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        </G>
      ))}
    </G>
  ),
};

/** A five-pointed star. */
function star(cx: number, cy: number, outer: number, inner: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${points.join(' L')} Z`;
}

/** The picture behind a land's level path. `deep` is the second half: mirrored, under a stronger sky. Only decoration. */
export function LandScene({ landId, hue, deep = false }: { landId: string; hue: Hue; deep?: boolean }) {
  const h = palette[hue];
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 420"
        preserveAspectRatio="xMidYMid slice"
        style={deep && { transform: [{ scaleX: -1 }] }}>
        <Defs>
          <LinearGradient id={`land-${landId}-${deep}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={deep ? h.base : h.soft} />
            <Stop offset="1" stopColor="#FFFFFF" />
          </LinearGradient>
        </Defs>
        <Rect x={-200} y={-200} width={760} height={820} fill={`url(#land-${landId}-${deep})`} />
        <G opacity={0.55}>{LANDMARKS[landId]}</G>
        <Path d="M-200 230 Q60 178 190 222 Q300 256 560 200 V620 H-200 Z" fill="#C4EFCF" />
        <Path d="M-200 330 Q80 280 200 322 Q310 356 560 306 V620 H-200 Z" fill="#9FE0B4" />
        {[
          [26, 300],
          [330, 382],
          [212, 398],
          [118, 262],
        ].map(([x, y], i) => (
          <G key={x}>
            <Circle cx={x} cy={y} r={7} fill={i % 2 ? '#FFFFFF' : h.base} />
            <Circle cx={x} cy={y} r={2.8} fill={palette.sunshine.base} />
          </G>
        ))}
      </Svg>
      <Cloud left="6%" top={10} width={70} />
      <Cloud left="66%" top={26} width={84} duration={12000} opacity={0.7} />
    </View>
  );
}
