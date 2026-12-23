import { rushRefillMs } from '@/games/rush';
import type { Difficulty, GameId } from '@/games/types';
import type { StoryLevel } from './chapters';

/**
 * Fog attacks: in Story battles the monster steals time, and right answers win it back.
 *  - Every so often (see ATTACK_EVERY_MS) the monster attacks and takes a few seconds.
 *  - Every right answer adds time, up to the time the level started with.
 *  - An attack never leaves less than ATTACK_MIN_LEFT_MS, so it can't end a battle by itself.
 */

/** Time between attacks. Games whose answers take longer get more room. */
export const ATTACK_EVERY_MS: Record<GameId, number> = {
  'color-match': 8_000,
  stroop: 8_000,
  'math-rush': 9_000,
  'color-math': 10_000,
  'pattern-logic': 11_000,
  'reaction-rush': 14_000,
  'number-memory': 16_000,
};

const ATTACK_MS: Record<Difficulty, number> = { easy: 3_000, medium: 3_000, hard: 4_000 };
const BOSS_EXTRA_MS = 1_000;

/** Attacks always leave the player at least this much time. */
export const ATTACK_MIN_LEFT_MS = 3_000;

/** Time a single attack takes on this level. */
export function attackMs(level: Pick<StoryLevel, 'difficulty' | 'boss'>): number {
  return ATTACK_MS[level.difficulty] + (level.boss ? BOSS_EXTRA_MS : 0);
}

/** Right answers win back this share of a Rush refill (battles start with far more time than a Rush). */
const REFILL_SHARE = 0.7;

/** Time won back by a right answer; longer numbers and bigger star patterns win back more. */
export function winBackMs(gameId: GameId, sequenceLength?: number): number {
  return Math.round((rushRefillMs(gameId, { sequenceLength }) * REFILL_SHARE) / 100) * 100;
}
