import { Image } from 'expo-image';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';
import type { MonsterDef, MonsterFeature, MonsterIcon, MonsterShape } from '@/story/chapters';

import { MONSTER_ICONS } from './monsterIcons';

/** muddled = grumpy and gray, hit = just took a hit, freed = the fog is gone and they're happy. */
export type MonsterMood = 'muddled' | 'hit' | 'freed';

const INK = '#303047';
const BLUSH = '#FF809F';
const GOLD = '#FCD34D';
const GOLD_DEEP = '#B7791F';
const HORN = '#FDE7B0';
const SW = 5; // outline width, shared by every monster so they read as one family

/* ------------------------------------------------------------------ */
/* Path helpers                                                        */
/* ------------------------------------------------------------------ */

/** Bumpy, cloud-like outline (same idea as Mo's brain). */
function bumpy(cx: number, cy: number, rx: number, ry: number, bumps: number, bulge: number): string {
  const step = (Math.PI * 2) / bumps;
  const pt = (a: number, k = 1) => [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)];
  const s = pt(-Math.PI / 2);
  let d = `M${s[0].toFixed(1)} ${s[1].toFixed(1)}`;
  for (let i = 0; i < bumps; i++) {
    const c = pt(-Math.PI / 2 + (i + 0.5) * step, bulge);
    const p = pt(-Math.PI / 2 + (i + 1) * step);
    d += ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }
  return `${d} Z`;
}

/** Soft-pointed star outline (snowball spikes). */
function spiky(cx: number, cy: number, n: number, outer: [number, number], inner: [number, number]): string {
  const step = (Math.PI * 2) / n;
  const at = (a: number, [rx, ry]: [number, number]) =>
    `${(cx + rx * Math.cos(a)).toFixed(1)} ${(cy + ry * Math.sin(a)).toFixed(1)}`;
  const a0 = -Math.PI / 2 - step / 2;
  let d = `M${at(a0, inner)}`;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * step;
    d += ` Q${at(a + step / 2, outer)} ${at(a + step, inner)}`;
  }
  return `${d} Z`;
}

/** Mirrors an x coordinate around the centre line. */
const mx = (x: number) => 200 - x;

/** Mirrors every "x y" pair of a path (all our mirrored paths use absolute coordinates). */
const flip = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${mx(Number(x))} ${y}`);

/* ------------------------------------------------------------------ */
/* Bodies: one silhouette per shape                                     */
/* ------------------------------------------------------------------ */

interface ShapeSpec {
  /** Where the face sits, and how big it is. */
  faceY: number;
  faceScale: number;
  /** Where a crown / horns sit on top of the head. */
  topY: number;
  hornDx: number;
  /** Feet under the body. */
  feet?: boolean;
  /** Lighter belly patch. */
  belly?: { cx: number; cy: number; rx: number; ry: number };
  /** Little shine stroke at the top-left of the body. */
  shine?: string;
}

const SPECS: Record<MonsterShape, ShapeSpec> = {
  blob: {
    faceY: 112,
    faceScale: 1,
    topY: 50,
    hornDx: 30,
    belly: { cx: 100, cy: 148, rx: 36, ry: 20 },
    shine: 'M56 96 Q60 74 78 62',
  },
  squid: { faceY: 92, faceScale: 1, topY: 38, hornDx: 32, shine: 'M54 82 Q58 58 76 46' },
  puff: {
    faceY: 112,
    faceScale: 1,
    topY: 60,
    hornDx: 30,
    feet: true,
    belly: { cx: 100, cy: 142, rx: 32, ry: 18 },
    shine: 'M54 94 Q60 74 78 66',
  },
  drop: {
    faceY: 128,
    faceScale: 0.95,
    topY: 40,
    hornDx: 14,
    belly: { cx: 100, cy: 156, rx: 30, ry: 15 },
    shine: 'M62 120 Q64 100 78 86',
  },
  cube: { faceY: 102, faceScale: 0.95, topY: 58, hornDx: 32, feet: true, shine: 'M54 96 Q54 74 70 66' },
  king: { faceY: 110, faceScale: 0.95, topY: 56, hornDx: 26, shine: 'M60 108 Q64 84 80 70' },
  bat: {
    faceY: 114,
    faceScale: 1,
    topY: 60,
    hornDx: 30,
    feet: true,
    belly: { cx: 100, cy: 148, rx: 30, ry: 17 },
    shine: 'M56 104 Q60 82 76 72',
  },
  slime: { faceY: 116, faceScale: 1, topY: 56, hornDx: 30, shine: 'M56 112 Q60 84 80 70' },
  moth: { faceY: 106, faceScale: 0.8, topY: 72, hornDx: 18, shine: 'M80 96 Q82 82 90 76' },
  spiky: { faceY: 114, faceScale: 0.95, topY: 58, hornDx: 28, feet: true, belly: { cx: 100, cy: 144, rx: 28, ry: 15 } },
  bean: {
    faceY: 124,
    faceScale: 1,
    topY: 66,
    hornDx: 32,
    feet: true,
    belly: { cx: 100, cy: 156, rx: 34, ry: 15 },
    shine: 'M54 116 Q56 92 76 80',
  },
  yeti: { faceY: 100, faceScale: 0.95, topY: 46, hornDx: 40, feet: true, belly: { cx: 100, cy: 108, rx: 40, ry: 32 } },
  ghost: { faceY: 100, faceScale: 1, topY: 44, hornDx: 28, shine: 'M58 104 Q60 72 82 56' },
  storm: { faceY: 112, faceScale: 1.05, topY: 62, hornDx: 32, shine: 'M44 104 Q50 82 70 72' },
};

const PUFF = bumpy(100, 114, 66, 56, 11, 1.2);
const STORM_BACK = bumpy(100, 128, 74, 46, 10, 1.22);
const STORM = bumpy(100, 114, 78, 56, 13, 1.18);
const SPIKY = spiky(100, 116, 12, [86, 76], [58, 52]);
const YETI = bumpy(100, 112, 62, 62, 18, 1.1);
const SQUID_ARMS = [
  'M60 124 Q42 150 56 168 Q62 176 72 168',
  'M84 132 Q76 158 88 174',
  'M116 132 Q124 158 112 174',
  'M140 124 Q158 150 144 168 Q138 176 128 168',
];
const BAT_EAR = 'M62 82 C46 58 44 26 56 14 C72 24 90 50 92 66 Z';
const BAT_EAR_INNER = 'M64 72 C56 56 56 38 60 30 C70 40 80 54 82 64 Z';
const BAT_WING = 'M52 112 C32 96 14 104 12 124 C22 120 28 128 36 126 C40 134 50 134 56 128 Z';
const MOTH_WINGS = [
  'M90 98 C60 52 18 48 16 80 C14 108 50 118 88 112 Z',
  'M88 120 C58 126 32 144 42 164 C52 180 80 162 92 134 Z',
];
const GHOST_ARM = 'M46 108 Q24 112 26 130 Q38 130 46 122 Z';
const FIN = 'M44 128 C24 118 14 134 20 150 C28 146 36 146 46 152 Z';

function Body({ shape, fill, accent }: { shape: MonsterShape; fill: string; accent: string }) {
  const line = { stroke: accent, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const body = (d: string) => <Path d={d} fill={fill} {...line} />;

  switch (shape) {
    case 'blob':
      return (
        <G>
          {body('M100 46 C146 46 166 86 166 124 C166 160 140 176 100 176 C60 176 34 160 34 124 C34 86 54 46 100 46 Z')}
          {/* ink splats */}
          <Circle cx={162} cy={172} r={7} fill={fill} {...line} strokeWidth={4} />
          <Circle cx={30} cy={170} r={4.5} fill={fill} {...line} strokeWidth={3.5} />
        </G>
      );

    case 'squid':
      return (
        <G>
          {SQUID_ARMS.map((d) => (
            <Path key={`o${d}`} d={d} stroke={accent} strokeWidth={22} fill="none" strokeLinecap="round" />
          ))}
          {SQUID_ARMS.map((d) => (
            <Path key={`f${d}`} d={d} stroke={fill} strokeWidth={12} fill="none" strokeLinecap="round" />
          ))}
          {body('M100 32 C146 32 164 66 164 100 C164 128 148 140 100 140 C52 140 36 128 36 100 C36 66 54 32 100 32 Z')}
          <Circle cx={60} cy={66} r={7} fill={accent} opacity={0.3} />
          <Circle cx={140} cy={60} r={5} fill={accent} opacity={0.3} />
          <Circle cx={128} cy={44} r={3.5} fill={accent} opacity={0.3} />
        </G>
      );

    case 'puff':
      return body(PUFF);

    case 'drop':
      return body(
        'M100 24 C114 56 164 92 164 130 C164 162 136 180 100 180 C64 180 36 162 36 130 C36 92 86 56 100 24 Z',
      );

    case 'cube':
      return (
        <G>
          {body('M68 56 H132 Q158 56 158 82 V146 Q158 172 132 172 H68 Q42 172 42 146 V82 Q42 56 68 56 Z')}
          {/* tally marks */}
          <G stroke={accent} strokeWidth={4} strokeLinecap="round" opacity={0.7}>
            <Path d="M80 144 V162 M90 144 V162 M100 144 V162 M110 144 V162" />
            <Path d="M74 160 L116 146" />
          </G>
        </G>
      );

    case 'king':
      return (
        <G>
          {/* tall cape collar */}
          <Path d="M60 94 L28 56 L78 74 Z" fill={accent} {...line} />
          <Path d={flip('M60 94 L28 56 L78 74 Z')} fill={accent} {...line} />
          {body('M100 50 C134 50 150 80 156 118 C162 156 144 176 100 176 C56 176 38 156 44 118 C50 80 66 50 100 50 Z')}
          {/* bow tie */}
          <Path
            d="M100 154 L82 144 L82 164 Z M100 154 L118 144 L118 164 Z"
            fill="#FB7185"
            stroke="#BE3455"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Circle cx={100} cy={154} r={5} fill="#FB7185" stroke="#BE3455" strokeWidth={3} />
        </G>
      );

    case 'bat':
      return (
        <G>
          <Path d={BAT_WING} fill={accent} {...line} />
          <Path d={flip(BAT_WING)} fill={accent} {...line} />
          <Path d={BAT_EAR} fill={fill} {...line} />
          <Path d={flip(BAT_EAR)} fill={fill} {...line} />
          <Path d={BAT_EAR_INNER} fill={BLUSH} opacity={0.45} />
          <Path d={flip(BAT_EAR_INNER)} fill={BLUSH} opacity={0.45} />
          <Ellipse cx={100} cy={116} rx={56} ry={58} fill={fill} {...line} />
        </G>
      );

    case 'slime':
      return (
        <G>
          {body(
            'M36 150 C36 92 62 52 100 52 C138 52 164 92 164 150 L164 160 Q164 172 156 172 Q148 172 148 162 Q146 180 132 180 Q120 180 120 166 Q118 174 108 174 Q98 174 98 164 Q96 182 80 182 Q66 182 66 166 Q62 174 52 174 Q36 174 36 160 Z',
          )}
          {/* bubbles inside the goo */}
          <Circle cx={132} cy={146} r={6} fill="#FFFFFF" opacity={0.45} />
          <Circle cx={146} cy={128} r={3.5} fill="#FFFFFF" opacity={0.45} />
          <Circle cx={62} cy={148} r={4} fill="#FFFFFF" opacity={0.45} />
        </G>
      );

    case 'moth':
      return (
        <G>
          {/* feathery antennae */}
          <Path
            d="M92 76 Q82 46 64 36 M108 76 Q118 46 136 36"
            stroke={accent}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
          />
          <Circle cx={64} cy={36} r={6} fill={fill} stroke={accent} strokeWidth={3.5} />
          <Circle cx={136} cy={36} r={6} fill={fill} stroke={accent} strokeWidth={3.5} />
          {MOTH_WINGS.map((d) => (
            <G key={d}>
              <Path d={d} fill={fill} {...line} />
              <Path d={flip(d)} fill={fill} {...line} />
            </G>
          ))}
          {/* wing spots */}
          <G fill={accent} opacity={0.3}>
            <Circle cx={44} cy={82} r={11} />
            <Circle cx={156} cy={82} r={11} />
            <Circle cx={62} cy={150} r={7} />
            <Circle cx={138} cy={150} r={7} />
          </G>
          <Ellipse cx={100} cy={120} rx={34} ry={50} fill={fill} {...line} />
          {/* fuzzy stripes */}
          <Path
            d="M74 146 Q100 154 126 146 M78 160 Q100 168 122 160"
            stroke={accent}
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
            opacity={0.45}
          />
        </G>
      );

    case 'spiky':
      return body(SPIKY);

    case 'bean':
      return body(
        'M38 122 C38 84 64 64 100 64 C136 64 162 84 162 122 C162 160 136 178 100 178 C64 178 38 160 38 122 Z',
      );

    case 'yeti':
      return (
        <G>
          {body(YETI)}
          {/* shaggy fur strands */}
          <Path
            d="M60 150 Q64 160 70 156 M130 156 Q136 160 140 150 M96 166 Q100 174 104 166"
            stroke={accent}
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
            opacity={0.5}
          />
          {/* big round snow-nose */}
          <Ellipse cx={100} cy={112} rx={6} ry={4} fill="#7CC4FF" stroke={accent} strokeWidth={2.5} />
        </G>
      );

    case 'ghost':
      return (
        <G>
          <Path d={GHOST_ARM} fill={fill} {...line} />
          <Path d={flip(GHOST_ARM)} fill={fill} {...line} />
          {/* wispy curl on top */}
          <Path
            d="M100 46 Q90 30 102 22 Q112 18 112 28"
            stroke={accent}
            strokeWidth={13}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d="M100 46 Q90 30 102 22 Q112 18 112 28"
            stroke={fill}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
          />
          {body(
            'M44 112 C44 66 68 42 100 42 C132 42 156 66 156 112 L156 166 Q150 176 140 168 Q132 160 124 170 Q116 180 108 170 Q100 160 92 170 Q84 180 76 170 Q68 160 60 168 Q50 176 44 166 Z',
          )}
        </G>
      );

    case 'storm':
      return (
        <G>
          <Path d={STORM_BACK} fill={accent} {...line} />
          {body(STORM)}
          {/* muddle swirl */}
          <Path
            d="M88 152 Q88 140 100 140 Q112 140 112 150 Q112 158 102 158 Q96 158 96 152"
            stroke={accent}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
            opacity={0.6}
          />
        </G>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Features                                                            */
/* ------------------------------------------------------------------ */

/** Drawn before the body, so their roots tuck in behind it. */
function BackFeature({
  feature,
  spec,
  accent,
  fill,
}: {
  feature: MonsterFeature;
  spec: ShapeSpec;
  accent: string;
  fill: string;
}) {
  const { topY: y, hornDx: dx } = spec;
  switch (feature) {
    case 'curlyHorns': {
      const l = `M${100 - dx} ${y + 8} C${88 - dx} ${y - 14} ${66 - dx} ${y - 14} ${66 - dx} ${y + 4} C${66 - dx} ${y + 16} ${80 - dx} ${y + 18} ${84 - dx} ${y + 8}`;
      return (
        <G>
          {[l, flip(l)].map((d) => (
            <G key={d}>
              <Path d={d} stroke={accent} strokeWidth={14} fill="none" strokeLinecap="round" />
              <Path d={d} stroke={HORN} strokeWidth={8} fill="none" strokeLinecap="round" />
            </G>
          ))}
        </G>
      );
    }
    case 'horns': {
      const horn = (x: number, dir: 1 | -1) =>
        `M${x - 9 * dir} ${y + 10} Q${x - 12 * dir} ${y - 14} ${x - 2 * dir} ${y - 24} Q${x + 2 * dir} ${y - 8} ${x + 11 * dir} ${y + 6} Z`;
      return (
        <G>
          <Path d={horn(100 - dx, 1)} fill={HORN} stroke={accent} strokeWidth={4} strokeLinejoin="round" />
          <Path d={horn(100 + dx, -1)} fill={HORN} stroke={accent} strokeWidth={4} strokeLinejoin="round" />
        </G>
      );
    }
    case 'fins':
      return (
        <G>
          <Path d={FIN} fill={fill} stroke={accent} strokeWidth={SW} strokeLinejoin="round" />
          <Path d={flip(FIN)} fill={fill} stroke={accent} strokeWidth={SW} strokeLinejoin="round" />
          {/* little fin on top */}
          <Path
            d="M100 30 Q112 14 122 22 Q114 30 108 44 Z"
            fill={fill}
            stroke={accent}
            strokeWidth={4}
            strokeLinejoin="round"
          />
        </G>
      );
    case 'antenna':
      return (
        <G>
          <Path
            d={`M100 ${y + 6} Q96 ${y - 14} 106 ${y - 28}`}
            stroke={accent}
            strokeWidth={SW}
            fill="none"
            strokeLinecap="round"
          />
          <Circle cx={106} cy={y - 32} r={9} fill={GOLD} stroke={accent} strokeWidth={4} />
          <Circle cx={103} cy={y - 35} r={2.5} fill="#FFFFFF" />
        </G>
      );
    default:
      return null;
  }
}

/** Drawn after the body and face. */
function FrontFeature({ feature, spec }: { feature: MonsterFeature; spec: ShapeSpec }) {
  const y = spec.topY;
  switch (feature) {
    case 'sprout':
      return (
        <G>
          <Path
            d={`M100 ${y + 2} Q98 ${y - 10} 102 ${y - 18}`}
            stroke="#2F9E6E"
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d={`M102 ${y - 16} C108 ${y - 28} 122 ${y - 28} 124 ${y - 22} C118 ${y - 14} 108 ${y - 12} 102 ${y - 16} Z`}
            fill="#6EE7B7"
            stroke="#2F9E6E"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <Path
            d={`M100 ${y - 10} C92 ${y - 18} 82 ${y - 16} 80 ${y - 10} C86 ${y - 4} 94 ${y - 4} 100 ${y - 10} Z`}
            fill="#6EE7B7"
            stroke="#2F9E6E"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        </G>
      );
    case 'crown': {
      const b = y + 8;
      return (
        <G>
          <Path
            d={`M68 ${b} L64 ${b - 30} L84 ${b - 16} L100 ${b - 38} L116 ${b - 16} L136 ${b - 30} L132 ${b} Z`}
            fill={GOLD}
            stroke={GOLD_DEEP}
            strokeWidth={4}
            strokeLinejoin="round"
          />
          <Circle cx={100} cy={b - 12} r={5} fill="#FB7185" />
          <Circle cx={78} cy={b - 8} r={3} fill="#60A5FA" />
          <Circle cx={122} cy={b - 8} r={3} fill="#6EE7B7" />
        </G>
      );
    }
    case 'nightcap':
      return (
        <G>
          <Path
            d={`M48 ${y + 26} C54 ${y - 8} 90 ${y - 20} 118 ${y - 12} C148 ${y - 4} 168 ${y + 18} 174 ${y + 44} C160 ${y + 32} 152 ${y + 28} 152 ${y + 22} Z`}
            fill="#60A5FA"
            stroke="#2F6FC0"
            strokeWidth={4}
            strokeLinejoin="round"
          />
          <Path
            d={`M46 ${y + 26} Q100 ${y + 4} 154 ${y + 22}`}
            stroke="#FFFFFF"
            strokeWidth={10}
            fill="none"
            strokeLinecap="round"
          />
          <Circle cx={174} cy={y + 48} r={9} fill="#FFFFFF" stroke="#2F6FC0" strokeWidth={3} />
          <Circle cx={92} cy={y} r={3} fill="#FFFFFF" opacity={0.8} />
          <Circle cx={128} cy={y + 4} r={3} fill="#FFFFFF" opacity={0.8} />
        </G>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Face                                                                */
/* ------------------------------------------------------------------ */

const EYES: Record<1 | 2 | 3, { x: number; y: number; k: number }[]> = {
  1: [{ x: 0, y: 0, k: 1.55 }],
  2: [
    { x: -20, y: 0, k: 1 },
    { x: 20, y: 0, k: 1 },
  ],
  3: [
    { x: -22, y: 4, k: 0.9 },
    { x: 22, y: 4, k: 0.9 },
    { x: 0, y: -20, k: 0.72 },
  ],
};

function Eye({ mood, side, fill }: { mood: MonsterMood; side: -1 | 0 | 1; fill: string }) {
  const line = {
    stroke: INK,
    strokeWidth: 4.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  if (mood === 'hit') {
    // squeezed shut: > <  (an X for a middle eye)
    if (side === 0) return <Path d="M-8 -8 L8 8 M-8 8 L8 -8" {...line} />;
    return <Path d={`M${8 * side} -8 L${-8 * side} 0 L${8 * side} 8`} {...line} />;
  }
  if (mood === 'freed') {
    // big sparkly eyes
    return (
      <G>
        <Ellipse cx={0} cy={0} rx={10} ry={12} fill={INK} />
        <Circle cx={3.5} cy={-4.5} r={4} fill="#FFFFFF" />
        <Circle cx={-3.5} cy={5} r={2} fill="#FFFFFF" />
      </G>
    );
  }
  // muddled: grumpy, heavy-lidded, with a frowning brow
  const brow = side === 0 ? 'M-12 -15 Q0 -9 12 -15' : side < 0 ? 'M-13 -17 L11 -9' : 'M13 -17 L-11 -9';
  return (
    <G>
      <Ellipse cx={0} cy={0} rx={11} ry={12} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
      <Circle cx={-side * 1.5} cy={3} r={5} fill={INK} />
      <Path d="M-12.5 0 C-12.5 -16 12.5 -16 12.5 0 Z" fill={fill} />
      <Path d="M-13 0 L13 0" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <Path d={brow} {...line} />
    </G>
  );
}

function Face({ mood, eyes, fill, monocle }: { mood: MonsterMood; eyes: 1 | 2 | 3; fill: string; monocle: boolean }) {
  const line = { stroke: INK, strokeWidth: 4.5, strokeLinecap: 'round' as const, fill: 'none' };
  const mouthY = eyes === 1 ? 32 : 26;
  const blushX = eyes === 1 ? 32 : 36;
  return (
    <G>
      {EYES[eyes].map((e) => (
        <G key={`${e.x},${e.y}`} transform={`translate(${e.x} ${e.y}) scale(${e.k})`}>
          <Eye mood={mood} side={e.x < 0 ? -1 : e.x > 0 ? 1 : 0} fill={fill} />
        </G>
      ))}
      {monocle ? (
        <G>
          <Circle cx={20} cy={0} r={16} fill="#FFFFFF" fillOpacity={0.15} stroke={GOLD_DEEP} strokeWidth={3} />
          <Path d="M35 6 Q44 22 34 38" stroke={GOLD_DEEP} strokeWidth={2} fill="none" />
        </G>
      ) : null}
      <G transform={`translate(0 ${mouthY})`}>
        {mood === 'freed' ? (
          <G>
            <Ellipse cx={-blushX} cy={-14} rx={8} ry={5} fill={BLUSH} opacity={0.55} />
            <Ellipse cx={blushX} cy={-14} rx={8} ry={5} fill={BLUSH} opacity={0.55} />
            <Path d="M-14 -4 Q0 18 14 -4 Z" fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <Path d="M-6 6 Q0 12 6 6 Q0 2 -6 6 Z" fill="#FF7A93" />
          </G>
        ) : mood === 'hit' ? (
          <G>
            <Ellipse cx={0} cy={0} rx={7} ry={9} fill={INK} />
            {/* sweat drop */}
            <Path
              d="M40 -52 Q47 -42 40 -36 Q33 -42 40 -52 Z"
              fill="#9BD3FF"
              stroke="#4A90C8"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </G>
        ) : (
          <G>
            {/* wobbly pout with one tiny fang: grumpy, never scary */}
            <Path d="M-13 0 Q-6 -6 0 0 Q6 6 13 0" {...line} />
            <Path d="M5 2.5 L8 10 L11 3" fill="#FFFFFF" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          </G>
        )}
      </G>
    </G>
  );
}

/* ------------------------------------------------------------------ */
/* Ambience                                                            */
/* ------------------------------------------------------------------ */

/** Little gray fog puffs drifting around a Muddled monster. */
function Fog() {
  return (
    <G opacity={0.55}>
      <Path d={bumpy(26, 58, 18, 10, 6, 1.3)} fill="#B9B6CC" />
      <Path d={bumpy(178, 72, 16, 9, 6, 1.3)} fill="#B9B6CC" />
      <Path d={bumpy(176, 166, 18, 9, 6, 1.3)} fill="#C9C6D9" />
      <Path d={bumpy(22, 150, 14, 8, 6, 1.3)} fill="#C9C6D9" />
    </G>
  );
}

function Sparkles() {
  const star = (x: number, y: number, r: number) =>
    `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
  return (
    <G>
      <Path d={star(24, 52, 11)} fill="#FCD34D" />
      <Path d={star(180, 66, 9)} fill="#6EE7B7" />
      <Path d={star(178, 162, 8)} fill="#60A5FA" />
      <Path d={star(22, 146, 8)} fill="#FB7185" />
    </G>
  );
}

/* ------------------------------------------------------------------ */
/* Monster                                                             */
/* ------------------------------------------------------------------ */

/** Animal badge with the mood drawn around it: sparkles when happy, fog when Muddled, a sweat drop on a hit. */
function MonsterBadge({
  icon,
  mood,
  friendly,
  size,
}: {
  icon: MonsterIcon;
  mood: MonsterMood;
  friendly: boolean;
  size: number;
}) {
  const happy = mood === 'freed' || friendly;
  const art = MONSTER_ICONS[icon];
  return (
    <>
      <Image
        source={happy ? art.happy : art.muddled}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessible={false}
      />
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill} pointerEvents="none">
        {happy ? <Sparkles /> : <Fog />}
        {mood === 'hit' ? (
          <Path
            d="M160 22 Q178 46 160 58 Q142 46 160 22 Z"
            fill="#9BD3FF"
            stroke="#4A90C8"
            strokeWidth={4}
            strokeLinejoin="round"
          />
        ) : null}
      </Svg>
    </>
  );
}

/** Original Thinkle creature art: every monster has its own silhouette, eyes and extras. */
function MonsterArt({ monster, mood, friendly }: { monster: MonsterDef; mood: MonsterMood; friendly: boolean }) {
  const happy = mood === 'freed' || friendly;
  const fill = happy ? monster.freed : monster.muddled;
  const spec = SPECS[monster.shape];
  const features = monster.features ?? [];
  const back: ReactNode[] = [];
  const front: ReactNode[] = [];
  for (const f of features) {
    back.push(<BackFeature key={f} feature={f} spec={spec} accent={monster.accent} fill={fill} />);
    front.push(<FrontFeature key={f} feature={f} spec={spec} />);
  }

  return (
    <G>
      <Ellipse cx={100} cy={188} rx={50} ry={6} fill={INK} opacity={0.08} />
      {happy ? <Sparkles /> : <Fog />}
      {spec.feet ? (
        <G>
          <Ellipse cx={74} cy={176} rx={15} ry={8} fill={monster.accent} />
          <Ellipse cx={126} cy={176} rx={15} ry={8} fill={monster.accent} />
        </G>
      ) : null}
      {back}
      <Body shape={monster.shape} fill={fill} accent={monster.accent} />
      {spec.belly ? (
        <Ellipse
          cx={spec.belly.cx}
          cy={spec.belly.cy}
          rx={spec.belly.rx}
          ry={spec.belly.ry}
          fill="#FFFFFF"
          opacity={0.3}
        />
      ) : null}
      {spec.shine ? (
        <Path d={spec.shine} stroke="#FFFFFF" strokeWidth={6} opacity={0.55} fill="none" strokeLinecap="round" />
      ) : null}
      <G transform={`translate(100 ${spec.faceY}) scale(${spec.faceScale})`}>
        <Face mood={mood} eyes={monster.eyes ?? 2} fill={fill} monocle={features.includes('monocle')} />
      </G>
      {front}
    </G>
  );
}

export interface MonsterProps {
  monster: MonsterDef;
  mood?: MonsterMood;
  size?: number;
  /** Change this to play a quick hit shake. */
  hitKey?: number;
  /** Change this to play a quick lunge at the player. */
  attackKey?: number;
  animated?: boolean;
  /** Always use the happy colors (duel rivals are friends, even when they take a hit). */
  friendly?: boolean;
}

export function Monster({
  monster,
  mood = 'muddled',
  size = 140,
  hitKey = 0,
  attackKey = 0,
  animated = true,
  friendly = false,
}: MonsterProps) {
  const reduceMotion = useReduceMotion();
  const bob = useSharedValue(0);
  const shake = useSharedValue(0);
  const lunge = useSharedValue(0);

  useEffect(() => {
    if (!animated || reduceMotion) {
      cancelAnimation(bob);
      bob.value = 0;
      return;
    }
    const speed = mood === 'freed' ? 500 : 1100;
    bob.value = withRepeat(
      withSequence(
        withTiming(mood === 'freed' ? -10 : -4, { duration: speed, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: speed, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
    return () => cancelAnimation(bob);
  }, [animated, reduceMotion, mood, bob]);

  useEffect(() => {
    if (!hitKey || reduceMotion) return;
    shake.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 70 }),
      withTiming(-5, { duration: 60 }),
      withTiming(0, { duration: 60 }),
    );
  }, [hitKey, reduceMotion, shake]);

  useEffect(() => {
    if (!attackKey || reduceMotion) return;
    lunge.value = withSequence(
      withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 240 }),
    );
  }, [attackKey, reduceMotion, lunge]);

  // Bob plus a soft squash-and-stretch, so the creature looks like it's breathing.
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value },
      { translateX: shake.value + lunge.value * 10 },
      { scale: 1 + lunge.value * 0.12 },
      { rotate: `${shake.value * 0.6}deg` },
      { scaleY: 1 - bob.value * 0.004 },
      { scaleX: 1 + bob.value * 0.003 },
    ],
  }));

  const freed = mood === 'freed';
  const label = friendly
    ? `${monster.name}${mood === 'hit' ? ', taking a hit' : ''}`
    : freed
      ? `${monster.name}, happy and free of the Muddle`
      : `${monster.name}, grumpy and Muddled`;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size }}>
      <Animated.View style={[{ width: size, height: size }, style]}>
        {monster.icon ? (
          <MonsterBadge icon={monster.icon} mood={mood} friendly={friendly} size={size} />
        ) : (
          <Svg width={size} height={size} viewBox="0 0 200 200">
            <MonsterArt monster={monster} mood={mood} friendly={friendly} />
          </Svg>
        )}
      </Animated.View>
    </View>
  );
}
