import type { Difficulty, Rng } from '../types';

/**
 * Star Snap — a pattern-memory game in a night sky.
 *
 * Stars light up on the grid, then hide. Tap every tile where a star was. Each "sky level"
 * makes the job harder: bigger skies and more stars, sleepy clouds that show up as decoys
 * (remember the stars only), stars that appear one at a time and must be tapped in the same
 * order, a sky that turns before you answer, drifting fog, and less time to look.
 */

export const MAX_SKY_LEVEL = 8;

export interface SkyRule {
  columns: 3 | 4 | 5;
  stars: number;
  /** Decoy clouds shown while memorising (never tap them). */
  clouds: number;
  /** Stars appear one by one and must be tapped back in the same order. */
  ordered: boolean;
  /** Fog drifts across the sky while you memorise: 0 none, 1 light, 2 thick. */
  fog: 0 | 1 | 2;
  /** The whole sky makes a quarter turn after the stars hide. */
  turns?: boolean;
}

/** What each sky level asks of you. */
export const SKY_RULES: SkyRule[] = [
  { columns: 3, stars: 3, clouds: 0, ordered: false, fog: 0 }, // 1: warm-up
  { columns: 3, stars: 4, clouds: 0, ordered: false, fog: 0 }, // 2: one more star
  { columns: 4, stars: 5, clouds: 0, ordered: false, fog: 0 }, // 3: bigger sky
  { columns: 4, stars: 5, clouds: 2, ordered: false, fog: 0 }, // 4: decoy clouds
  { columns: 4, stars: 4, clouds: 0, ordered: true, fog: 0 }, // 5: order matters
  { columns: 4, stars: 4, clouds: 0, ordered: false, fog: 0, turns: true }, // 6: the sky turns
  { columns: 5, stars: 7, clouds: 3, ordered: false, fog: 1 }, // 7: galaxy + fog
  { columns: 5, stars: 6, clouds: 0, ordered: true, fog: 2 }, // 8: star storm
];

/** Rounds solved before each sky level begins. Harder settings climb sooner. */
const SKY_THRESHOLDS: Record<Difficulty, number[]> = {
  easy: [0, 3, 6, 10, 14, 18, 22, 27],
  medium: [0, 2, 5, 8, 11, 14, 18, 23],
  hard: [0, 2, 4, 7, 10, 13, 16, 20],
};

export function skyLevel(difficulty: Difficulty, solved: number): number {
  const t = SKY_THRESHOLDS[difficulty];
  let level = 1;
  for (let i = 1; i < t.length; i++) if (solved >= t[i]) level = i + 1;
  return level;
}

/** How long the whole pattern stays up, per difficulty: base + per star. */
const LOOK_TIME: Record<Difficulty, { base: number; perStar: number; perStep: number }> = {
  easy: { base: 1100, perStar: 450, perStep: 700 },
  medium: { base: 850, perStar: 380, perStep: 600 },
  hard: { base: 650, perStar: 320, perStep: 500 },
};

/** Looking time shrinks as the sky level climbs. */
const LOOK_SPEED = [1, 1, 0.95, 0.9, 0.9, 1, 0.85, 0.8];

export interface StarRound {
  level: number;
  columns: 3 | 4 | 5;
  /** Star tiles; for ordered rounds this is also the order to tap them in. */
  stars: number[];
  clouds: number[];
  ordered: boolean;
  fog: 0 | 1 | 2;
  turns: boolean;
  /** Unordered rounds: how long the whole pattern is shown (ms). */
  showMs: number;
  /** Ordered rounds: how long each star is shown, one after another (ms). */
  stepMs: number;
}

function pickCells(count: number, cells: number, taken: Set<number>, rng: Rng): number[] {
  const out: number[] = [];
  while (out.length < count) {
    const c = Math.floor(rng() * cells);
    if (!taken.has(c)) {
      taken.add(c);
      out.push(c);
    }
  }
  return out;
}

export function generateStarRound(difficulty: Difficulty, solved: number, rng: Rng): StarRound {
  const level = skyLevel(difficulty, solved);
  const rule = SKY_RULES[level - 1];
  // Easy keeps the same skies but with one fewer star from level 3 on, and fewer clouds.
  const stars = difficulty === 'easy' && level >= 3 ? rule.stars - 1 : rule.stars;
  const clouds = difficulty === 'easy' ? Math.max(0, rule.clouds - 1) : rule.clouds;
  const cells = rule.columns * rule.columns;
  const taken = new Set<number>();
  const starCells = pickCells(stars, cells, taken, rng);
  const cloudCells = pickCells(clouds, cells, taken, rng);
  const look = LOOK_TIME[difficulty];
  const speed = LOOK_SPEED[level - 1];
  return {
    level,
    columns: rule.columns,
    stars: starCells,
    clouds: cloudCells,
    ordered: rule.ordered,
    fog: rule.fog,
    turns: !!rule.turns,
    showMs: Math.round((look.base + look.perStar * stars) * speed),
    stepMs: Math.round(look.perStep * speed),
  };
}

export type TapResult = 'found' | 'complete' | 'again' | 'miss';

/**
 * Checks a tap during recall. `found` is the stars already tapped (in order).
 * - 'found' / 'complete': a right star (complete when it was the last one).
 * - 'again': a star already found — ignored, no penalty.
 * - 'miss': not a star, or (in ordered rounds) the wrong star next.
 */
export function checkTap(round: StarRound, found: number[], cell: number): TapResult {
  if (found.includes(cell)) return 'again';
  const right = round.ordered ? round.stars[found.length] === cell : round.stars.includes(cell);
  if (!right) return 'miss';
  return found.length + 1 === round.stars.length ? 'complete' : 'found';
}

/** Bonus points for bigger and trickier patterns. */
export function patternBonus(round: StarRound): number {
  return (
    Math.max(0, round.stars.length - 3) * 5 +
    (round.ordered ? 10 : 0) +
    (round.turns ? 12 : 0) +
    round.clouds.length * 2
  );
}

/** Where a tile ends up after the sky makes a quarter turn to the right. */
export function turnedCell(cell: number, columns: number): number {
  const row = Math.floor(cell / columns);
  const column = cell % columns;
  return column * columns + (columns - 1 - row);
}

/** A short cheer when a new sky level begins. */
export const SKY_LEVEL_MESSAGES: Record<number, string> = {
  2: 'Sky 2 — one more star!',
  3: 'Sky 3 — a bigger sky!',
  4: 'Sky 4 — sleepy clouds! Remember the stars only.',
  5: 'Sky 5 — order matters! Tap them in the same order.',
  6: 'Sky 6 — the whole sky turns! Follow the moon.',
  7: 'Sky 7 — galaxy! Mind the fog.',
  8: 'Sky 8 — star storm!',
};
