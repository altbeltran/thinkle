import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { MonsterHead as HeadKind } from '@/story/chapters';

/**
 * Original Thinkle mascot heads: big, bold cartoon animal faces with thick outlines.
 * Every character here is drawn from scratch for Thinkle — none is based on a real team
 * or brand mascot. Each head has three moods: Muddled (grumpy, washed gray by the fog),
 * hit (eyes squeezed shut) and freed (bright colors and a big toothy grin).
 *
 * All art lives in a 200×200 viewBox, the same as the rest of the monster art.
 */

export type { HeadKind };

type Mood = 'muddled' | 'hit' | 'freed';

const INK = '#303047';
const SW = 5;
const FOG_GRAY = '#8E8CA6';
const GOLD = '#FCD34D';
const GOLD_DEEP = '#B7791F';
const BLUSH = '#FF809F';
const MOUTH = '#7A2E3B';
const TONGUE = '#FF7A93';
const WHITE = '#FFFFFF';

/** Mixes two hex colors; used to wash a head gray while it's Muddled. */
function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

interface Palette {
  main: string;
  second: string;
  third: string;
}

/** Bright, freed colors for each head. */
const COLORS: Record<HeadKind, Palette> = {
  raccoon: { main: '#8E9BB3', second: '#FFFFFF', third: '#3E4258' },
  octopus: { main: '#B794FF', second: '#D9C8FF', third: '#8A63E6' },
  bear: { main: '#B7835A', second: '#F2D3B0', third: '#7A5236' },
  frog: { main: '#5FD07A', second: '#C9F2C9', third: '#2F8F4E' },
  bee: { main: '#FFD43B', second: '#FFF3B0', third: '#3A3550' },
  lion: { main: '#F5B942', second: '#FFE7B3', third: '#C0662A' },
  bat: { main: '#4FBFA0', second: '#D2F5EA', third: '#2E7F6B' },
  axolotl: { main: '#FFA9C6', second: '#FFE1EB', third: '#FF5E92' },
  owl: { main: '#B9825A', second: '#F6E7D2', third: '#F59E42' },
  penguin: { main: '#3A3F5C', second: '#FFFFFF', third: '#F59E42' },
  sloth: { main: '#A88A6E', second: '#EAD8C0', third: '#5E4634' },
  yak: { main: '#E9EEF8', second: '#B9C4DA', third: '#FDE7B0' },
  cat: { main: '#575C82', second: '#E6E8F5', third: '#FF9EB5' },
  dragon: { main: '#8B5CF6', second: '#C4F1A8', third: '#FDE7B0' },
};

/** Where the eyes and mouth sit on each head. */
interface Layout {
  eyeY: number;
  eyeDx: number;
  eyeScale: number;
  mouthY: number;
  mouthW: number;
  /** Beaked heads show the beak instead of a mouth. */
  beak?: boolean;
}

const LAYOUT: Record<HeadKind, Layout> = {
  raccoon: { eyeY: 98, eyeDx: 25, eyeScale: 1, mouthY: 146, mouthW: 22 },
  octopus: { eyeY: 98, eyeDx: 24, eyeScale: 1.05, mouthY: 136, mouthW: 22 },
  bear: { eyeY: 96, eyeDx: 25, eyeScale: 1, mouthY: 146, mouthW: 22 },
  frog: { eyeY: 74, eyeDx: 31, eyeScale: 1.05, mouthY: 130, mouthW: 40 },
  bee: { eyeY: 104, eyeDx: 25, eyeScale: 1.1, mouthY: 142, mouthW: 24 },
  lion: { eyeY: 98, eyeDx: 24, eyeScale: 0.95, mouthY: 148, mouthW: 22 },
  bat: { eyeY: 100, eyeDx: 25, eyeScale: 1, mouthY: 144, mouthW: 24 },
  axolotl: { eyeY: 102, eyeDx: 30, eyeScale: 0.8, mouthY: 134, mouthW: 30 },
  owl: { eyeY: 100, eyeDx: 25, eyeScale: 1.15, mouthY: 130, mouthW: 0, beak: true },
  penguin: { eyeY: 102, eyeDx: 22, eyeScale: 0.95, mouthY: 136, mouthW: 0, beak: true },
  sloth: { eyeY: 102, eyeDx: 25, eyeScale: 0.9, mouthY: 146, mouthW: 20 },
  yak: { eyeY: 96, eyeDx: 28, eyeScale: 0.95, mouthY: 154, mouthW: 22 },
  cat: { eyeY: 100, eyeDx: 25, eyeScale: 1, mouthY: 142, mouthW: 18 },
  dragon: { eyeY: 92, eyeDx: 27, eyeScale: 1, mouthY: 152, mouthW: 26 },
};

const outline = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const };
const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
};

/** Mirrors an "x y" path around the head's centre line. */
const flip = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)} ${y}`);

/* ------------------------------------------------------------------ */
/* Face parts                                                          */
/* ------------------------------------------------------------------ */

function Eye({ mood, side, lid }: { mood: Mood; side: -1 | 1; lid: string }) {
  if (mood === 'hit') return <Path d={`M${9 * side} -9 L${-9 * side} 0 L${9 * side} 9`} {...line} strokeWidth={4.5} />;
  if (mood === 'freed') {
    return (
      <G>
        <Ellipse cx={0} cy={0} rx={13} ry={16} fill={WHITE} stroke={INK} strokeWidth={3.5} />
        <Circle cx={-side * 1.5} cy={-1} r={7.5} fill={INK} />
        <Circle cx={-side * 1.5 + 3} cy={-4.5} r={3} fill={WHITE} />
        {/* happy, raised brow */}
        <Path d={`M-10 -24 Q0 -30 10 -24`} {...line} strokeWidth={3.5} />
      </G>
    );
  }
  // Muddled: heavy lid and a cross brow — grumpy, never scary.
  return (
    <G>
      <Ellipse cx={0} cy={0} rx={13} ry={15} fill={WHITE} stroke={INK} strokeWidth={3} />
      <Circle cx={-side * 2} cy={4} r={6} fill={INK} />
      <Path d="M-14.5 1 C-14.5 -19 14.5 -19 14.5 1 Z" fill={lid} />
      <Path d="M-15 1 L15 1" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <Path d={side < 0 ? 'M-15 -20 L12 -11' : 'M15 -20 L-12 -11'} {...line} strokeWidth={4.5} />
    </G>
  );
}

function Mouth({ mood, w, fang }: { mood: Mood; w: number; fang?: boolean }) {
  if (mood === 'hit') {
    return (
      <G>
        <Ellipse cx={0} cy={4} rx={8} ry={10} fill={MOUTH} stroke={INK} strokeWidth={3} />
        <Path d="M58 -60 Q65 -50 58 -44 Q51 -50 58 -60 Z" fill="#9BD3FF" stroke="#4A90C8" strokeWidth={2} />
      </G>
    );
  }
  if (mood === 'freed') {
    // The big mascot grin: open mouth, a row of teeth and a tongue.
    return (
      <G>
        <Path d={`M${-w} 0 Q0 ${w * 1.25} ${w} 0 Z`} fill={MOUTH} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <Path d={`M${-w + 5} 2 L${w - 5} 2 L${w - 9} 9 L${-w + 9} 9 Z`} fill={WHITE} />
        <Ellipse cx={0} cy={w * 0.62} rx={w * 0.42} ry={w * 0.22} fill={TONGUE} />
        {fang ? (
          <G>
            <Path d={`M${-w + 8} 2 L${-w + 12} 13 L${-w + 16} 2 Z`} fill={WHITE} stroke={INK} strokeWidth={1.5} />
            <Path d={`M${w - 8} 2 L${w - 12} 13 L${w - 16} 2 Z`} fill={WHITE} stroke={INK} strokeWidth={1.5} />
          </G>
        ) : null}
      </G>
    );
  }
  return (
    <G>
      <Path d="M-15 4 Q-7 -4 0 3 Q7 10 15 2" {...line} strokeWidth={4.5} />
      <Path d="M5 5.5 L8 13 L11 6" fill={WHITE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    </G>
  );
}

function Cheeks({ y, dx }: { y: number; dx: number }) {
  return (
    <G opacity={0.55}>
      <Ellipse cx={100 - dx} cy={y} rx={10} ry={6} fill={BLUSH} />
      <Ellipse cx={100 + dx} cy={y} rx={10} ry={6} fill={BLUSH} />
    </G>
  );
}

function Crown({ y }: { y: number }) {
  return (
    <G>
      <Path
        d={`M72 ${y + 22} L68 ${y - 4} L86 ${y + 8} L100 ${y - 12} L114 ${y + 8} L132 ${y - 4} L128 ${y + 22} Z`}
        fill={GOLD}
        stroke={GOLD_DEEP}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Circle cx={100} cy={y + 12} r={4.5} fill="#FB7185" />
    </G>
  );
}

/* ------------------------------------------------------------------ */
/* Heads                                                               */
/* ------------------------------------------------------------------ */

/** The round head every animal starts from. */
const roundHead = (fill: string, rx = 64, ry = 58, cy = 110) => (
  <Ellipse cx={100} cy={cy} rx={rx} ry={ry} fill={fill} {...outline} />
);

/** Back layer (behind the head), head, and markings — everything except eyes and mouth. */
function HeadShape({ kind, c }: { kind: HeadKind; c: Palette }): ReactNode {
  switch (kind) {
    case 'raccoon': {
      const ear = 'M44 92 L50 34 L90 60 Z';
      return (
        <G>
          <Path d={ear} fill={c.main} {...outline} />
          <Path d={flip(ear)} fill={c.main} {...outline} />
          <Path d="M54 78 L57 48 L78 62 Z" fill={c.third} />
          <Path d={flip('M54 78 L57 48 L78 62 Z')} fill={c.third} />
          {roundHead(c.main)}
          {/* the "smudge": a bandit mask across the eyes */}
          <Path d="M38 100 Q56 74 100 90 Q144 74 162 100 Q146 120 100 108 Q54 120 38 100 Z" fill={c.third} />
          <Path d="M90 56 L100 82 L110 56" fill={c.third} />
          <Ellipse cx={100} cy={136} rx={32} ry={24} fill={c.second} {...outline} strokeWidth={3} />
          <Ellipse cx={100} cy={124} rx={10} ry={7} fill={INK} />
        </G>
      );
    }
    case 'octopus': {
      const arm = (d: string) => (
        <G>
          <Path d={d} stroke={INK} strokeWidth={26} strokeLinecap="round" fill="none" />
          <Path d={d} stroke={c.main} strokeWidth={17} strokeLinecap="round" fill="none" />
        </G>
      );
      return (
        <G>
          {arm('M58 150 Q30 168 40 184 Q50 192 56 180')}
          {arm(flip('M58 150 Q30 168 40 184 Q50 192 56 180'))}
          {arm('M84 160 Q78 186 92 188')}
          {arm(flip('M84 160 Q78 186 92 188'))}
          <Ellipse cx={100} cy={98} rx={64} ry={68} fill={c.main} {...outline} />
          <Circle cx={66} cy={58} r={8} fill={c.second} />
          <Circle cx={134} cy={52} r={10} fill={c.second} />
          <Circle cx={150} cy={78} r={6} fill={c.second} />
          <Circle cx={52} cy={84} r={5} fill={c.second} />
        </G>
      );
    }
    case 'bear':
      return (
        <G>
          <Circle cx={50} cy={64} r={22} fill={c.main} {...outline} />
          <Circle cx={150} cy={64} r={22} fill={c.main} {...outline} />
          <Circle cx={50} cy={64} r={11} fill={c.second} />
          <Circle cx={150} cy={64} r={11} fill={c.second} />
          {roundHead(c.main)}
          <Ellipse cx={100} cy={136} rx={34} ry={26} fill={c.second} {...outline} strokeWidth={3} />
          <Ellipse cx={100} cy={122} rx={12} ry={8} fill={c.third} stroke={INK} strokeWidth={3} />
        </G>
      );
    case 'frog':
      return (
        <G>
          <Circle cx={69} cy={74} r={26} fill={c.main} {...outline} />
          <Circle cx={131} cy={74} r={26} fill={c.main} {...outline} />
          <Ellipse cx={100} cy={124} rx={74} ry={50} fill={c.main} {...outline} />
          <Ellipse cx={100} cy={150} rx={50} ry={20} fill={c.second} />
          <Circle cx={94} cy={110} r={2.8} fill={INK} />
          <Circle cx={106} cy={110} r={2.8} fill={INK} />
          {/* cover the seams between eye bumps and the head */}
          <Ellipse cx={100} cy={96} rx={58} ry={18} fill={c.main} />
        </G>
      );
    case 'bee':
      return (
        <G>
          <Ellipse
            cx={34}
            cy={82}
            rx={26}
            ry={16}
            fill={WHITE}
            opacity={0.85}
            {...outline}
            strokeWidth={3}
            transform="rotate(-30 34 82)"
          />
          <Ellipse
            cx={166}
            cy={82}
            rx={26}
            ry={16}
            fill={WHITE}
            opacity={0.85}
            {...outline}
            strokeWidth={3}
            transform="rotate(30 166 82)"
          />
          <Path d="M84 60 Q74 34 62 22" {...line} />
          <Path d="M116 60 Q126 34 138 22" {...line} />
          <Circle cx={60} cy={20} r={9} fill={c.third} />
          <Circle cx={140} cy={20} r={9} fill={c.third} />
          {roundHead(c.main)}
          <Path d="M50 80 Q100 46 150 80 L146 94 Q100 62 54 94 Z" fill={c.third} />
          <Path d="M42 120 Q36 106 40 98" stroke={c.third} strokeWidth={8} fill="none" strokeLinecap="round" />
          <Path d={flip('M42 120 Q36 106 40 98')} stroke={c.third} strokeWidth={8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'lion': {
      const mane = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <Circle key={i} cx={100 + Math.cos(a) * 70} cy={112 + Math.sin(a) * 64} r={24} fill={c.third} {...outline} />
        );
      });
      return (
        <G>
          {mane}
          <Ellipse cx={100} cy={112} rx={78} ry={72} fill={c.third} />
          <Circle cx={58} cy={68} r={14} fill={c.main} {...outline} />
          <Circle cx={142} cy={68} r={14} fill={c.main} {...outline} />
          {roundHead(c.main, 58, 56, 112)}
          <Ellipse cx={100} cy={138} rx={30} ry={22} fill={c.second} {...outline} strokeWidth={3} />
          <Path
            d="M88 120 Q100 114 112 120 L100 132 Z"
            fill="#6B3A1E"
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Crown y={28} />
        </G>
      );
    }
    case 'bat': {
      // Wide, scalloped wing-ears — the bat's signature.
      const ear = 'M60 92 Q36 92 14 54 Q28 58 30 44 Q42 52 44 36 Q58 54 84 66 Z';
      const inner = 'M58 82 Q40 80 28 60 Q38 62 40 52 Q48 60 50 50 Q60 64 74 70 Z';
      return (
        <G>
          <Path d={ear} fill={c.main} {...outline} />
          <Path d={flip(ear)} fill={c.main} {...outline} />
          <Path d={inner} fill={c.third} />
          <Path d={flip(inner)} fill={c.third} />
          {roundHead(c.main)}
          <Ellipse cx={100} cy={132} rx={30} ry={20} fill={c.second} />
          <Path d="M92 120 Q100 112 108 120 Q100 128 92 120 Z" fill={c.third} stroke={INK} strokeWidth={3} />
        </G>
      );
    }
    case 'axolotl': {
      const frond = (x: number, y: number, r: number) => (
        <Ellipse
          cx={x}
          cy={y}
          rx={20}
          ry={8}
          fill={c.third}
          {...outline}
          strokeWidth={3.5}
          transform={`rotate(${r} ${x} ${y})`}
        />
      );
      return (
        <G>
          {frond(38, 84, -30)}
          {frond(30, 110, 0)}
          {frond(38, 136, 30)}
          {frond(162, 84, 30)}
          {frond(170, 110, 0)}
          {frond(162, 136, -30)}
          <Ellipse cx={100} cy={112} rx={66} ry={54} fill={c.main} {...outline} />
          <Ellipse cx={100} cy={140} rx={40} ry={16} fill={c.second} />
        </G>
      );
    }
    case 'owl': {
      const tuft = 'M46 76 L40 36 L78 58 Z';
      return (
        <G>
          <Path d={tuft} fill={c.main} {...outline} />
          <Path d={flip(tuft)} fill={c.main} {...outline} />
          {roundHead(c.main)}
          <Circle cx={75} cy={100} r={29} fill={c.second} />
          <Circle cx={125} cy={100} r={29} fill={c.second} />
          <Path
            d="M60 150 Q100 170 140 150"
            stroke={c.second}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
            opacity={0.6}
          />
        </G>
      );
    }
    case 'penguin':
      return (
        <G>
          {roundHead(c.main)}
          {/* white face shaped like a heart */}
          <Path
            d="M100 84 C88 64 46 70 50 108 C54 140 84 158 100 162 C116 158 146 140 150 108 C154 70 112 64 100 84 Z"
            fill={c.second}
          />
          {/* knitted hat with a snowflake bobble */}
          <Path d="M44 86 Q48 36 100 32 Q152 36 156 86 Z" fill="#7CC4FF" {...outline} />
          <Path d="M42 86 L158 86 L156 100 L44 100 Z" fill="#4E9BE0" {...outline} strokeWidth={4} />
          <Circle cx={100} cy={28} r={13} fill={WHITE} {...outline} strokeWidth={4} />
          <Path
            d="M100 20 L100 36 M93 24 L107 32 M107 24 L93 32"
            stroke="#7CC4FF"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </G>
      );
    case 'sloth':
      return (
        <G>
          {roundHead(c.main)}
          <Ellipse cx={100} cy={114} rx={50} ry={44} fill={c.second} />
          {/* sleepy eye stripes */}
          <Path d="M54 92 Q72 86 88 100 Q80 120 60 116 Z" fill={c.third} />
          <Path d={flip('M54 92 Q72 86 88 100 Q80 120 60 116 Z')} fill={c.third} />
          <Ellipse cx={100} cy={126} rx={11} ry={7} fill={INK} />
          {/* floppy nightcap */}
          <Path d="M46 84 Q60 30 112 40 Q150 48 176 92 L150 82 Q120 70 60 82 Z" fill="#6E8BFF" {...outline} />
          <Circle cx={176} cy={96} r={11} fill={WHITE} {...outline} strokeWidth={4} />
          <Path d="M46 84 Q100 70 152 84" stroke={WHITE} strokeWidth={8} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'yak': {
      const horn = 'M54 80 Q20 76 16 40 Q34 58 60 64 Z';
      return (
        <G>
          <Path d={horn} fill={c.third} {...outline} />
          <Path d={flip(horn)} fill={c.third} {...outline} />
          {roundHead(c.main, 64, 60, 112)}
          {/* shaggy fringe */}
          <Path
            d="M44 96 Q52 64 70 78 Q76 56 92 74 Q100 52 108 74 Q124 56 130 78 Q148 64 156 96 Q140 84 128 96 Q116 82 100 96 Q84 82 72 96 Q60 84 44 96 Z"
            fill={c.second}
            {...outline}
            strokeWidth={3.5}
          />
          <Ellipse cx={100} cy={142} rx={40} ry={24} fill={c.second} {...outline} strokeWidth={3} />
          <Ellipse cx={88} cy={138} rx={4} ry={6} fill={INK} />
          <Ellipse cx={112} cy={138} rx={4} ry={6} fill={INK} />
        </G>
      );
    }
    case 'cat': {
      const ear = 'M44 94 L48 30 L92 62 Z';
      return (
        <G>
          <Path d={ear} fill={c.main} {...outline} />
          <Path d={flip(ear)} fill={c.main} {...outline} />
          <Path d="M54 80 L56 46 L80 62 Z" fill={c.third} />
          <Path d={flip('M54 80 L56 46 L80 62 Z')} fill={c.third} />
          {roundHead(c.main)}
          <Ellipse cx={100} cy={132} rx={28} ry={18} fill={c.second} />
          <Path d="M92 122 L108 122 L100 131 Z" fill={c.third} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Path d="M64 128 L30 120 M64 136 L30 140" {...line} strokeWidth={3} />
          <Path d={flip('M64 128 L30 120 M64 136 L30 140')} {...line} strokeWidth={3} />
        </G>
      );
    }
    case 'dragon': {
      const horn = 'M58 68 Q40 40 30 22 Q58 34 74 58 Z';
      const frill = 'M44 94 L12 78 L30 100 L8 112 L34 116 L20 134 L48 126 Z';
      return (
        <G>
          <Path d={frill} fill={c.second} {...outline} strokeWidth={4} />
          <Path d={flip(frill)} fill={c.second} {...outline} strokeWidth={4} />
          <Path d={horn} fill={c.third} {...outline} />
          <Path d={flip(horn)} fill={c.third} {...outline} />
          {/* spiky crest */}
          <Path d="M80 56 L88 34 L98 54 L108 32 L116 56 Z" fill={c.second} {...outline} strokeWidth={4} />
          {roundHead(c.main, 62, 56, 106)}
          <Ellipse cx={100} cy={144} rx={44} ry={28} fill={c.second} {...outline} />
          <Ellipse cx={86} cy={134} rx={4.5} ry={6} fill={INK} />
          <Ellipse cx={114} cy={134} rx={4.5} ry={6} fill={INK} />
          {/* forehead scales */}
          <Path
            d="M86 70 Q93 62 100 70 Q107 62 114 70"
            stroke={c.second}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
          />
          <Path d="M92 80 Q100 72 108 80" stroke={c.second} strokeWidth={4} fill="none" strokeLinecap="round" />
          {/* little puffs of smoke */}
          <Circle cx={60} cy={126} r={6} fill="#E4E2EE" stroke={INK} strokeWidth={2} />
          <Circle cx={52} cy={116} r={4} fill="#E4E2EE" stroke={INK} strokeWidth={2} />
          <Crown y={20} />
        </G>
      );
    }
  }
}

/** A beak in place of a mouth: closed when grumpy, open and chirpy when freed. */
function Beak({ mood, color, y }: { mood: Mood; color: string; y: number }) {
  if (mood === 'freed') {
    return (
      <G>
        <Path d={`M86 ${y - 8} L114 ${y - 8} L100 ${y + 4} Z`} fill={color} {...outline} strokeWidth={3.5} />
        <Path d={`M90 ${y + 8} L110 ${y + 8} L100 ${y + 22} Z`} fill={color} {...outline} strokeWidth={3.5} />
        <Ellipse cx={100} cy={y + 6} rx={7} ry={4} fill={TONGUE} />
      </G>
    );
  }
  return <Path d={`M86 ${y - 8} L114 ${y - 8} L100 ${y + 14} Z`} fill={color} {...outline} strokeWidth={3.5} />;
}

/** One complete mascot head, ready to sit inside a 200×200 <Svg>. */
export function MascotHead({ kind, mood }: { kind: HeadKind; mood: Mood }) {
  const bright = COLORS[kind];
  // While Muddled, the fog washes every color toward gray.
  const c: Palette =
    mood === 'freed'
      ? bright
      : {
          main: mix(bright.main, FOG_GRAY, 0.6),
          second: mix(bright.second, FOG_GRAY, 0.45),
          third: mix(bright.third, FOG_GRAY, 0.55),
        };
  const L = LAYOUT[kind];
  const lid =
    kind === 'raccoon' ? c.third : kind === 'owl' || kind === 'penguin' || kind === 'sloth' ? c.second : c.main;
  return (
    <G>
      <Ellipse cx={100} cy={190} rx={52} ry={6} fill={INK} opacity={0.08} />
      <HeadShape kind={kind} c={c} />
      {mood === 'freed' ? <Cheeks y={L.eyeY + 26} dx={L.eyeDx + 14} /> : null}
      {([-1, 1] as const).map((side) => (
        <G key={side} transform={`translate(${100 + side * L.eyeDx} ${L.eyeY}) scale(${L.eyeScale})`}>
          <Eye mood={mood} side={side} lid={lid} />
        </G>
      ))}
      {kind === 'lion' ? (
        <G>
          <Circle cx={124} cy={98} r={18} fill={WHITE} fillOpacity={0.15} stroke={GOLD_DEEP} strokeWidth={3} />
          <Path d="M141 104 Q150 122 140 138" stroke={GOLD_DEEP} strokeWidth={2} fill="none" />
        </G>
      ) : null}
      {L.beak ? (
        <Beak mood={mood} color={c.third} y={L.mouthY} />
      ) : (
        <G transform={`translate(100 ${L.mouthY})`}>
          <Mouth mood={mood} w={L.mouthW} fang={kind === 'bat' || kind === 'dragon'} />
        </G>
      )}
    </G>
  );
}
