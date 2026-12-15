import type { GameId } from './types';

/**
 * Rush mode: a survival clock.
 *  - You start with RUSH_START_MS on the clock.
 *  - Every right answer refills some time (more for games whose answers take longer),
 *    but the clock never holds more than RUSH_MAX_MS, so time can't be banked forever.
 *  - Each in-round level makes the clock drain faster.
 *  - Wrong answers cost nothing extra — the clock simply keeps running.
 *  - The round ends when the clock reaches zero.
 */
export const RUSH_START_MS = 15_000;
export const RUSH_MAX_MS = 20_000;

/** Time refilled per right answer, tuned to how long a typical answer takes in each game. */
export const RUSH_REFILL_MS: Record<GameId, number> = {
  'color-match': 1800,
  stroop: 2000,
  'math-rush': 2600,
  'color-math': 3800,
  'number-memory': 0, // depends on the number's length, see rushRefillMs
  'pattern-logic': 4200,
  'reaction-rush': 2200,
};

/** Longer numbers take longer to watch and type, so Digit Vault refills by length. */
export function rushRefillMs(gameId: GameId, sequenceLength?: number): number {
  if (gameId === 'number-memory') return 2500 + 900 * Math.max(3, sequenceLength ?? 3);
  return RUSH_REFILL_MS[gameId];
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
