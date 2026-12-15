import { randInt } from '../rng';
import { stageFor } from '../scoring';
import type { Difficulty, Rng } from '../types';

/**
 * Star Snap — stars pop up on the grid; tap them quickly. Sleepy clouds may
 * appear too: leave them alone! Tapping empty tiles is ignored (no penalty).
 *
 * The longer you keep catching stars, the higher the "sky level" climbs:
 *   1. one star at a time (a lone cloud now and then on Medium/Hard)
 *   2. extra clouds crowd in beside the star
 *   3. two stars at once
 *   4. the sky grows to 4×4: three stars, drifting fog
 *   5. four stars and more clouds
 *   6. mega sky — 5×5, four stars, crowds of clouds, thick fog
 *   7. galaxy storm — 5×5, five stars, a sky full of clouds
 * In skies with several stars, each star fades out on its own timer, so
 * they vanish one by one — and every sky level fades them faster.
 * Sometimes a sky is only clouds: the challenge is to wait it out.
 */
export const REACTION_GRID = 9;
export const MAX_SKY_LEVEL = 7;

export interface ReactionPlan {
  delayMs: number;
  /** Time until the last star fades — the whole sky's lifetime. */
  windowMs: number;
  /** 3 → 3×3 grid, 4 → 4×4, 5 → 5×5. */
  columns: 3 | 4 | 5;
  /** Cells holding stars to tap. */
  stars: number[];
  /** When each star (same order as `stars`) fades away, in ms after the sky appears. */
  starLifeMs: number[];
  /** Cells holding sleepy clouds to leave alone. */
  clouds: number[];
  /** 1–7, see above. */
  skyLevel: number;
  /** Drifting fog over the grid: 0 none, 1 light, 2 thick. */
  fog: 0 | 1 | 2;
  /** The first star, or the first cloud in an all-cloud sky. */
  cell: number;
  /** True when this sky has no stars at all — wait it out. */
  isDecoy: boolean;
}

const WINDOW_MS: Record<Difficulty, number> = { easy: 1800, medium: 1300, hard: 1000 };
const DECOY_CHANCE: Record<Difficulty, number> = { easy: 0, medium: 0.2, hard: 0.3 };
export const PRACTICE_WINDOW_MS = 3500;

/** Successful taps needed to reach each sky level (index 0 = level 1). */
const SKY_THRESHOLDS: Record<Difficulty, number[]> = {
  easy: [0, 8, 16, 28, 42, 58, 76],
  medium: [0, 6, 13, 22, 34, 48, 64],
  hard: [0, 5, 11, 18, 28, 40, 54],
};

/** Which sky level a player has reached after this many successful taps. */
export function skyLevel(difficulty: Difficulty, successesSoFar = 0): number {
  const t = SKY_THRESHOLDS[difficulty];
  let level = 1;
  for (let i = 1; i < t.length; i++) if (successesSoFar >= t[i]) level = i + 1;
  return level;
}

/** Each in-round level shortens the tap window by 10%, down to 60% of the start. */
export function reactionWindow(difficulty: Difficulty, practice: boolean, successesSoFar = 0): number {
  if (practice) return PRACTICE_WINDOW_MS;
  const stage = stageFor(successesSoFar, 5);
  return Math.round(WINDOW_MS[difficulty] * Math.max(0.6, 1 - 0.1 * (stage - 1)));
}

/** On top of that, each sky level makes stars fade faster still (level 7 ≈ 70% of the time). */
const SKY_SPEED = [1, 1, 0.95, 0.9, 0.85, 0.78, 0.7];

/** Clouds start appearing on Easy from level 3; on Medium/Hard they get more common. */
export function decoyChance(difficulty: Difficulty, successesSoFar = 0): number {
  const stage = stageFor(successesSoFar, 5);
  if (difficulty === 'easy') return stage >= 3 ? 0.12 : 0;
  return Math.min(DECOY_CHANCE[difficulty] + 0.03 * (stage - 1), 0.4);
}

/** How many stars and clouds a sky level shows. */
function skyMix(level: number, difficulty: Difficulty, rng: Rng): { stars: number; clouds: number } {
  const gentle = difficulty === 'easy';
  switch (level) {
    case 1:
      return { stars: 1, clouds: 0 };
    case 2:
      return { stars: 1, clouds: gentle ? 1 : 2 };
    case 3:
      return { stars: 2, clouds: gentle ? 2 : randInt(rng, 2, 3) };
    case 4:
      return { stars: 3, clouds: gentle ? 3 : randInt(rng, 3, 4) };
    case 5:
      return { stars: 4, clouds: gentle ? 4 : randInt(rng, 5, 6) };
    case 6:
      return { stars: 4, clouds: gentle ? 6 : randInt(rng, 6, 8) };
    default:
      return { stars: 5, clouds: gentle ? 7 : randInt(rng, 8, 10) };
  }
}

/** Picks `count` distinct cells from 0..size-1, skipping any in `avoid`. */
function pickCells(rng: Rng, size: number, count: number, avoid: Set<number>): number[] {
  const free = Array.from({ length: size }, (_, i) => i).filter((i) => !avoid.has(i));
  const out: number[] = [];
  while (out.length < count && free.length > 0) {
    out.push(free.splice(randInt(rng, 0, free.length - 1), 1)[0]);
  }
  return out;
}

export function planReactionRound(
  difficulty: Difficulty,
  rng: Rng,
  practice = false,
  previousCell?: number,
  successesSoFar = 0,
): ReactionPlan {
  const stage = stageFor(successesSoFar, 5);
  const level = skyLevel(difficulty, successesSoFar);
  const columns: 3 | 4 | 5 = level >= 6 ? 5 : level >= 4 ? 4 : 3;
  const size = columns * columns;
  const base = Math.round(reactionWindow(difficulty, practice, successesSoFar) * (practice ? 1 : SKY_SPEED[level - 1]));
  const delayMs = randInt(rng, 450, Math.max(900, 1600 - stage * 100));
  const fog: 0 | 1 | 2 = level >= 6 ? 2 : level >= 4 ? 1 : 0;

  // Level 1 keeps the classic single target: a star, or now and then a lone cloud.
  if (level === 1) {
    let cell = randInt(rng, 0, REACTION_GRID - 1);
    if (cell === previousCell) cell = (cell + randInt(rng, 1, REACTION_GRID - 1)) % REACTION_GRID;
    const isDecoy = rng() < decoyChance(difficulty, successesSoFar);
    return {
      delayMs,
      windowMs: base,
      columns,
      stars: isDecoy ? [] : [cell],
      starLifeMs: isDecoy ? [] : [base],
      clouds: isDecoy ? [cell] : [],
      skyLevel: level,
      fog,
      cell,
      isDecoy,
    };
  }

  const mix = skyMix(level, difficulty, rng);
  // Now and then a sky is all clouds — patience wins it.
  const cloudOnly = difficulty !== 'easy' && rng() < 0.12;
  const avoid = new Set<number>(previousCell !== undefined && previousCell < size ? [previousCell] : []);
  const stars = cloudOnly ? [] : pickCells(rng, size, mix.stars, avoid);
  const clouds = pickCells(rng, size, cloudOnly ? mix.clouds + 1 : mix.clouds, new Set([...stars, ...avoid]));
  // More stars get a bit more time, and bigger skies a little for searching —
  // but the stars fade one by one, in a random order, across that time.
  const search = columns === 5 ? 350 : columns === 4 ? 200 : 0;
  const windowMs = Math.round(base * (1 + 0.7 * Math.max(0, stars.length - 1)) + search);
  const order = pickCells(rng, stars.length, stars.length, new Set());
  const starLifeMs = stars.map((_, i) =>
    stars.length === 1 ? windowMs : Math.round(windowMs * (0.55 + (0.45 * (order[i] + 1)) / stars.length)),
  );
  return {
    delayMs,
    windowMs,
    columns,
    stars,
    starLifeMs,
    clouds,
    skyLevel: level,
    fog,
    cell: stars[0] ?? clouds[0],
    isDecoy: stars.length === 0,
  };
}

export type ReactionOutcome = 'hit' | 'decoy-tapped' | 'missed' | 'decoy-avoided';

export function isSuccess(outcome: ReactionOutcome): boolean {
  return outcome === 'hit' || outcome === 'decoy-avoided';
}

/** Faster taps earn a bigger bonus (up to +25). */
export function reactionBonus(reactionMs: number, windowMs: number): number {
  return Math.max(0, Math.min(25, Math.round((windowMs - reactionMs) / 40)));
}
