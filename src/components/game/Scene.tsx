import { memo, type ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { palette } from '@/theme/tokens';
import { Sparkle } from '../ui/Backdrop';

/** The place each game is played in. All of them stay dark, so the game's colors keep a strong contrast. */
export type SceneName = 'pond' | 'studio' | 'stadium' | 'lab' | 'vault' | 'river' | 'sky';

const SKY: Record<SceneName, [string, string]> = {
  pond: ['#1D3F66', '#14233F'],
  studio: ['#38305C', '#29264A'],
  stadium: ['#2F3566', '#23223F'],
  lab: ['#3A2C5A', '#272646'],
  vault: ['#23414B', '#1B2A3A'],
  river: ['#2A3563', '#1B2B4A'],
  sky: ['#34315E', '#211F40'],
};

const BITS: Record<SceneName, ReactElement> = {
  pond: (
    <G>
      <Path d="M60 0 L110 0 L70 200 L-10 200 Z" fill="#FFFFFF" opacity={0.045} />
      <Path d="M170 0 L200 0 L215 200 L140 200 Z" fill="#FFFFFF" opacity={0.045} />
      <Path d="M0 186 Q40 172 90 184 T190 182 T300 178 L300 200 L0 200 Z" fill="#2B3F5E" />
      <Path
        d="M22 190 Q12 168 24 152 Q32 138 24 122"
        stroke="#2F7A6B"
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M38 192 Q48 174 38 160 Q32 150 38 140"
        stroke="#286A60"
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M280 190 Q290 170 279 156 Q271 142 280 128"
        stroke="#2F7A6B"
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={262} cy={188} r={9} fill="#3A4F73" />
      <Circle cx={64} cy={191} r={7} fill="#3A4F73" />
    </G>
  ),
  studio: (
    <G>
      <Path
        d="M30 26 Q44 8 58 26 Q78 30 62 44 Q62 62 44 52 Q22 60 28 44 Q12 34 30 26 Z"
        fill="#FF5A5F"
        opacity={0.16}
      />
      <Path d="M246 30 Q262 14 272 34 Q290 42 272 54 Q262 70 250 54 Q230 48 246 30 Z" fill="#4EA8FF" opacity={0.18} />
      <Circle cx={92} cy={22} r={5} fill="#4ADE80" opacity={0.22} />
      <Circle cx={222} cy={18} r={4} fill="#FFD93D" opacity={0.25} />
      <Rect x={0} y={176} width={300} height={24} fill="#4A3F70" />
      <Rect x={0} y={174} width={300} height={3} fill="#6A5B98" />
      {/* The easel that holds the word. */}
      <Path
        d="M150 22 V60 M143 34 L108 190 M157 34 L192 190 M122 140 H178"
        stroke="#8A6A4F"
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
    </G>
  ),
  stadium: (
    <G>
      <Path d="M20 0 L70 0 L120 160 L-30 160 Z" fill="#FFF6D6" opacity={0.05} />
      <Path d="M230 0 L280 0 L330 160 L180 160 Z" fill="#FFF6D6" opacity={0.05} />
      {[28, 40, 52, 248, 260, 272].map((x) => (
        <Circle key={x} cx={x} cy={9} r={4} fill={palette.sunshine.base} opacity={0.85} />
      ))}
      <Path d="M0 166 L300 166 L300 200 L0 200 Z" fill="#8A3F3A" />
      <Path d="M0 177 H300 M0 189 H300" stroke="#F3E8DC" strokeWidth={1.6} opacity={0.5} />
    </G>
  ),
  lab: (
    <G>
      <G opacity={0.2} fill="none" strokeWidth={9}>
        <Path d="M20 200 A130 130 0 0 1 280 200" stroke="#FF5A5F" />
        <Path d="M30 200 A120 120 0 0 1 270 200" stroke="#FF9F1C" />
        <Path d="M40 200 A110 110 0 0 1 260 200" stroke="#FFD93D" />
        <Path d="M50 200 A100 100 0 0 1 250 200" stroke="#4ADE80" />
        <Path d="M60 200 A90 90 0 0 1 240 200" stroke="#4EA8FF" />
        <Path d="M70 200 A80 80 0 0 1 230 200" stroke="#B794FF" />
      </G>
      <Sparkle x={24} y={24} size={6} color={palette.sunshine.base} />
      <Sparkle x={276} y={30} size={5} color={palette.lavender.base} />
    </G>
  ),
  vault: (
    <G>
      <Path d="M0 50 H300 M0 100 H300 M0 150 H300" stroke="#0F1D28" strokeWidth={2} opacity={0.6} />
      <Path
        d="M60 0 V50 M180 0 V50 M120 50 V100 M240 50 V100 M60 100 V150 M180 100 V150 M120 150 V200 M240 150 V200"
        stroke="#0F1D28"
        strokeWidth={2}
        opacity={0.6}
      />
      {[14, 286].flatMap((x) =>
        [16, 66, 116, 166].map((y) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.5} fill="#4B6B78" />),
      )}
    </G>
  ),
  river: (
    <G>
      <Path d="M0 0 H300 V30 Q250 44 200 30 T100 30 T0 32 Z" fill="#2C5A4C" />
      <Path d="M0 172 Q50 160 100 172 T200 172 T300 168 V200 H0 Z" fill="#2C5A4C" />
      <Path
        d="M20 66 q10 -7 20 0 t20 0 M206 58 q10 -7 20 0 t20 0 M120 104 q10 -7 20 0 t20 0 M30 140 q10 -7 20 0 t20 0 M226 138 q10 -7 20 0 t20 0"
        stroke="#6FA8D8"
        strokeWidth={2.5}
        strokeLinecap="round"
        fill="none"
        opacity={0.35}
      />
      <Ellipse cx={26} cy={18} rx={13} ry={8} fill="#3F7A5E" />
      <Ellipse cx={270} cy={186} rx={16} ry={8} fill="#3F7A5E" />
      <Circle cx={262} cy={16} r={4} fill={palette.coral.base} opacity={0.8} />
      <Circle cx={34} cy={186} r={4} fill={palette.sunshine.base} opacity={0.8} />
    </G>
  ),
  sky: (
    <G>
      <Sparkle x={24} y={24} size={6} color={palette.sunshine.base} />
      <Sparkle x={276} y={36} size={5} color={palette.lavender.base} />
      <Circle cx={262} cy={176} r={3} fill={palette.sky.base} opacity={0.6} />
      <Circle cx={40} cy={170} r={2.5} fill={palette.coral.base} opacity={0.6} />
      <Circle cx={150} cy={14} r={2} fill="#FFFFFF" opacity={0.4} />
    </G>
  ),
};

/** Draws once per round: nothing here moves or changes while playing. */
export const Scene = memo(function Scene({ name }: { name: SceneName }) {
  const [top, bottom] = SKY[name];
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 300 200" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`scene-${name}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        </Defs>
        <Rect width={300} height={200} fill={`url(#scene-${name})`} />
      </Svg>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 300 200"
        preserveAspectRatio="xMidYMax slice"
        style={StyleSheet.absoluteFill}>
        {BITS[name]}
      </Svg>
    </View>
  );
});
