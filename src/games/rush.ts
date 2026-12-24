import type { Difficulty, GameId } from './types';

/**
 * Rush mode: a survival clock — the one timed mode for every game.
 *  - You start with RUSH_START_MS on the clock.
 *  - Every right answer refills some time (more for games whose answers take longer)…
 *  - …but refills SHRINK as you go: 10% smaller every RUSH_SHRINK_EVERY right answers, down to
 *    RUSH_MIN_REFILL_SHARE of the original. Together with the faster drain, every run ends eventually.
 *  - Harder difficulties refill less and hold less time (see RUSH_DIFFICULTY).
 *  - Each in-round level makes the clock drain faster.
 *  - Wrong answers cost nothing extra — the clock simply keeps running.
 *  - The round ends when the clock reaches zero.
 */
export const RUSH_START_MS = 15_000;

/** Per-difficulty tuning: how generous each refill is, and the most time the clock can hold. */
export const RUSH_DIFFICULTY: Record<Difficulty, { refill: number; maxMs: number }> = {
  easy: { refill: 1.15, maxMs: 20_000 },
  medium: { refill: 1, maxMs: 18_000 },
  hard: { refill: 0.85, maxMs: 15_000 },
};

/** The most time the clock can hold on the easiest setting (used for the HUD ring). */
export const RUSH_MAX_MS = RUSH_DIFFICULTY.easy.maxMs;

export function rushMaxMs(difficulty: Difficulty): number {
  return RUSH_DIFFICULTY[difficulty].maxMs;
}

/** Refills get 10% smaller every this many right answers… */
export const RUSH_SHRINK_EVERY = 5;
/** …but never below this share of the starting refill. */
export const RUSH_MIN_REFILL_SHARE = 0.3;

/** Time refilled per right answer at the start of a run, tuned to how long a typical answer takes. */
export const RUSH_REFILL_MS: Record<GameId, number> = {
  'color-match': 1800,
  stroop: 2000,
  'math-rush': 2600,
  'color-math': 3800,
  'number-memory': 0, // depends on the number's length, see rushRefillMs
  'pattern-logic': 4200,
  'reaction-rush': 0, // depends on how many stars, see rushRefillMs
};

/** Extra time for each tap after the first, for answers made of several. */
export const RUSH_EXTRA_TAP_MS = 350;

/**
 * Star Snap spends a few seconds of every round just showing the stars, however quick you are.
 * This part of its refill never shrinks, so good players do get to see the highest skies.
 */
export const RUSH_WATCH_MS = 1200;

/** Share of the full refill still given after `correctSoFar` right answers: 1, 0.9, 0.81… ≥ 0.3. */
export function rushRefillShare(correctSoFar: number, floor = RUSH_MIN_REFILL_SHARE): number {
  const steps = Math.floor(Math.max(0, correctSoFar) / RUSH_SHRINK_EVERY);
  return Math.max(floor, Math.round(0.9 ** steps * 100) / 100);
}

/**
 * Time refilled for the next right answer. Longer numbers take longer to watch and type,
 * so Digit Vault refills by length; Star Snap refills by how many stars were in the pattern.
 * `correctSoFar` counts right answers before this one.
 */
export function rushRefillMs(
  gameId: GameId,
  opts: {
    sequenceLength?: number;
    /** Taps the answer took. Popping four bubbles takes longer than one, so it wins back more. */
    taps?: number;
    correctSoFar?: number;
    difficulty?: Difficulty;
    floor?: number;
  } = {},
): number {
  const size = Math.max(3, opts.sequenceLength ?? 3);
  const base =
    gameId === 'number-memory'
      ? 2500 + 900 * size
      : gameId === 'reaction-rush'
        ? 1500 + 800 * size
        : RUSH_REFILL_MS[gameId] + RUSH_EXTRA_TAP_MS * (Math.max(1, opts.taps ?? 1) - 1);
  const tune = RUSH_DIFFICULTY[opts.difficulty ?? 'medium'].refill;
  const watching = gameId === 'reaction-rush' ? RUSH_WATCH_MS : 0;
  return Math.round(((base * rushRefillShare(opts.correctSoFar ?? 0, opts.floor) + watching) * tune) / 100) * 100;
}

/** The clock gets 12% faster every this many right answers… */
export const RUSH_SPEEDUP_EVERY = 6;
/** …up to this speed, so even great players eventually run out of time. */
export const RUSH_MAX_RATE = 2;

/** Drain speed after `correctSoFar` right answers: 1×, 1.12×, 1.24×… capped at 2×. */
export function rushDrainRate(correctSoFar: number): number {
  const steps = Math.floor(Math.max(0, correctSoFar) / RUSH_SPEEDUP_EVERY);
  return Math.min(RUSH_MAX_RATE, Math.round((1 + 0.12 * steps) * 100) / 100);
}

/** "1.2×" style label for the HUD. */
export function formatRate(rate: number): string {
  return `${Number(rate.toFixed(1))}×`;
}
