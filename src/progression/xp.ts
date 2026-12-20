import type { SessionResult } from '@/games/types';

export const TIMED_XP_CAP = 120;

/**
 * XP for a finished round. Any round with at least one answer earns XP,
 * so trying always pays off.
 */
export function xpForSession(result: Pick<SessionResult, 'mode' | 'correct' | 'attempts' | 'accuracy'>): number {
  if (result.attempts === 0) return 0;
  const accuracyBonus = result.accuracy >= 80 ? 10 : 0;
  return Math.min(10 + result.correct * 2 + accuracyBonus, TIMED_XP_CAP);
}
