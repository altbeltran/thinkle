import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { GameId } from '@/games/types';
import { palette } from '@/theme/tokens';
import { Sparkle } from '../ui/Backdrop';

/** Original mini illustration for each game, drawn on a soft rounded tile. */
export function GameArt({ id, size = 72 }: { id: GameId; size?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 72 72">
        {ART[id]}
      </Svg>
    </View>
  );
}

const font = { fontFamily: 'Nunito_900Black', fontWeight: '900' as const };

const ART: Record<GameId, React.ReactElement> = {
  'color-match': (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.coral.soft} />
      <Path
        d="M36 14 C50 14 60 24 60 36 C60 44 54 46 49 45 C44 44 42 48 44 52 C46 57 42 60 36 60 C23 60 12 50 12 37 C12 24 22 14 36 14 Z"
        fill="#FFFFFF"
        stroke={palette.coral.deep}
        strokeWidth={2.5}
      />
      <Circle cx={26} cy={30} r={5} fill="#FF5A5F" />
      <Circle cx={38} cy={24} r={5} fill="#FFD93D" />
      <Circle cx={49} cy={31} r={5} fill="#4EA8FF" />
      <Circle cx={25} cy={44} r={5} fill="#4ADE80" />
      <Sparkle x={58} y={56} size={5} color={palette.sunshine.base} />
    </G>
  ),
  stroop: (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.lavender.soft} />
      <Rect x={10} y={18} width={52} height={36} rx={12} fill={palette.lavender.deep} />
      <SvgText x={36} y={42} textAnchor="middle" fontSize={17} fill="#FFD93D" {...font}>
        BLUE
      </SvgText>
      <Sparkle x={60} y={14} size={5} color={palette.sky.base} />
      <Sparkle x={12} y={60} size={4} color={palette.coral.base} />
    </G>
  ),
  'math-rush': (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.sky.soft} />
      <Rect x={12} y={12} width={22} height={22} rx={8} fill={palette.sky.base} />
      <Rect x={38} y={12} width={22} height={22} rx={8} fill={palette.coral.base} />
      <Rect x={12} y={38} width={22} height={22} rx={8} fill={palette.mint.base} />
      <Rect x={38} y={38} width={22} height={22} rx={8} fill={palette.sunshine.base} />
      <SvgText x={23} y={30} textAnchor="middle" fontSize={18} fill="#FFFFFF" {...font}>
        +
      </SvgText>
      <SvgText x={49} y={30} textAnchor="middle" fontSize={18} fill="#FFFFFF" {...font}>
        −
      </SvgText>
      <SvgText x={23} y={56} textAnchor="middle" fontSize={16} fill="#065F46" {...font}>
        ×
      </SvgText>
      <SvgText x={49} y={56} textAnchor="middle" fontSize={16} fill="#92400E" {...font}>
        ÷
      </SvgText>
    </G>
  ),
  'color-math': (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.sunshine.soft} />
      <Rect x={10} y={12} width={52} height={14} rx={7} fill="#FF5A5F" />
      <Rect x={10} y={30} width={52} height={14} rx={7} fill="#4EA8FF" />
      <Rect x={10} y={48} width={52} height={14} rx={7} fill="#4ADE80" />
      <SvgText x={36} y={23} textAnchor="middle" fontSize={11} fill="#FFFFFF" {...font}>
        3 + 4
      </SvgText>
      <SvgText x={36} y={41} textAnchor="middle" fontSize={11} fill="#FFFFFF" {...font}>
        2 × 5
      </SvgText>
      <SvgText x={36} y={59} textAnchor="middle" fontSize={11} fill="#14532D" {...font}>
        9 − 1
      </SvgText>
    </G>
  ),
  'number-memory': (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.mint.soft} />
      <Rect x={16} y={14} width={44} height={34} rx={10} fill={palette.mint.base} transform="rotate(8 38 31)" />
      <Rect x={12} y={20} width={44} height={34} rx={10} fill="#FFFFFF" stroke={palette.mint.deep} strokeWidth={2.5} />
      <SvgText x={34} y={43} textAnchor="middle" fontSize={16} fill={palette.mint.deep} {...font}>
        742
      </SvgText>
      <Circle cx={56} cy={56} r={8} fill={palette.lavender.base} />
      <Path
        d="M52 56 L55 59 L60 53"
        stroke="#FFFFFF"
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </G>
  ),
  'pattern-logic': (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.grape.soft} />
      <Circle cx={16} cy={36} r={6} fill={palette.grape.base} />
      <Circle cx={30} cy={36} r={6} fill={palette.sky.base} />
      <Circle cx={44} cy={36} r={6} fill={palette.grape.base} />
      <Circle
        cx={58}
        cy={36}
        r={8}
        fill="#FFFFFF"
        stroke={palette.grape.deep}
        strokeWidth={2.5}
        strokeDasharray="3 3"
      />
      <SvgText x={58} y={41} textAnchor="middle" fontSize={12} fill={palette.grape.deep} {...font}>
        ?
      </SvgText>
      <Path
        d="M16 22 Q23 14 30 22 M30 22 Q37 14 44 22 M44 22 Q51 14 58 22"
        stroke={palette.grape.deep}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  ),
  'reaction-rush': (
    <G>
      <Rect x={2} y={2} width={68} height={68} rx={22} fill={palette.peach.soft} />
      <Circle cx={36} cy={36} r={22} fill="#FFFFFF" stroke={palette.peach.base} strokeWidth={3} />
      <Circle cx={36} cy={36} r={13} fill={palette.peach.base} opacity={0.4} />
      <Path
        d="M36 22 L40 31 L50 32 L42.5 38.5 L45 48 L36 43 L27 48 L29.5 38.5 L22 32 L32 31 Z"
        fill={palette.sunshine.base}
        stroke={palette.peach.deep}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M58 12 L54 20 L59 20 L55 28"
        stroke={palette.peach.deep}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </G>
  ),
};
