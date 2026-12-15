import type { SessionResult } from '@/games/types';

export const TIMED_XP_CAP = 120;
export const PRACTICE_XP_CAP = 40;

/**
 * XP for a finished round. Any round with at least one answer earns XP,
 * so trying always pays off. Practice earns a little less (it has no clock).
 */
export function xpForSession(result: Pick<SessionResult, 'mode' | 'correct' | 'attempts' | 'accuracy'>): number {
  if (result.attempts === 0) return 0;
  if (result.mode === 'practice') {
    return Math.min(5 + result.correct, PRACTICE_XP_CAP);
  }
  const accuracyBonus = result.accuracy >= 80 ? 10 : 0;
  return Math.min(10 + result.correct * 2 + accuracyBonus, TIMED_XP_CAP);
}
