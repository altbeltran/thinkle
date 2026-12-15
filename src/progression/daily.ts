import { GAMES } from '@/games/registry';
import { createRng, hashString, pick, sample } from '@/games/rng';
import type { GameId, GameMode, SessionResult } from '@/games/types';

/** Local calendar day as YYYY-MM-DD. */
export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole days from `fromKey` to `toKey` (positive when `toKey` is later). */
export function daysBetween(fromKey: string, toKey: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toKey) - toUtc(fromKey)) / 86_400_000);
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export const WORKOUT_SIZE = 3;
export const WORKOUT_BONUS_XP = 50;
export const CHALLENGE_BONUS_XP = 30;

/** Three games picked the same way for everyone on a given day (seeded by the date). */
export function dailyWorkout(key: string): GameId[] {
  const rng = createRng(hashString(`workout:${key}`));
  return sample(
    rng,
    GAMES.map((g) => g.id),
    WORKOUT_SIZE,
  );
}

export type ChallengeMetric = 'score' | 'correct' | 'streak';

export interface DailyChallenge {
  gameId: GameId;
  mode: Exclude<GameMode, 'practice'>;
  metric: ChallengeMetric;
  target: number;
  description: string;
}

interface ChallengeTemplate {
  metric: ChallengeMetric;
  mode: Exclude<GameMode, 'practice'>;
  target: number;
}

/** Targets tuned to be reachable on Easy with a little effort. */
const TEMPLATES: Record<GameId, ChallengeTemplate[]> = {
  'color-match': [
    { metric: 'correct', mode: 'timed30', target: 12 },
    { metric: 'streak', mode: 'timed60', target: 10 },
  ],
  stroop: [
    { metric: 'correct', mode: 'timed60', target: 15 },
    { metric: 'streak', mode: 'timed30', target: 6 },
  ],
  'math-rush': [
    { metric: 'correct', mode: 'timed60', target: 15 },
    { metric: 'score', mode: 'timed30', target: 150 },
  ],
  'color-math': [
    { metric: 'correct', mode: 'timed60', target: 10 },
    { metric: 'streak', mode: 'timed60', target: 5 },
  ],
  'number-memory': [
    { metric: 'correct', mode: 'timed60', target: 4 },
    { metric: 'streak', mode: 'timed60', target: 3 },
  ],
  'pattern-logic': [
    { metric: 'correct', mode: 'timed60', target: 8 },
    { metric: 'streak', mode: 'timed60', target: 5 },
  ],
  'reaction-rush': [
    { metric: 'correct', mode: 'timed30', target: 10 },
    { metric: 'score', mode: 'timed60', target: 400 },
  ],
};

export function describeChallenge(gameName: string, t: ChallengeTemplate): string {
  const seconds = t.mode === 'timed30' ? 30 : 60;
  switch (t.metric) {
    case 'correct':
      return `Get ${t.target} right in a ${seconds}s round of ${gameName}`;
    case 'streak':
      return `Get ${t.target} in a row in a ${seconds}s round of ${gameName}`;
    case 'score':
      return `Score ${t.target}+ points in a ${seconds}s round of ${gameName}`;
  }
}

export function dailyChallenge(key: string): DailyChallenge {
  const rng = createRng(hashString(`challenge:${key}`));
  const game = pick(rng, GAMES);
  const template = pick(rng, TEMPLATES[game.id]);
  return { gameId: game.id, ...template, description: describeChallenge(game.name, template) };
}

export function challengeValue(challenge: DailyChallenge, result: SessionResult): number {
  switch (challenge.metric) {
    case 'correct':
      return result.correct;
    case 'streak':
      return result.bestStreak;
    case 'score':
      return result.score;
  }
}

export function isChallengeMet(challenge: DailyChallenge, result: SessionResult): boolean {
  return (
    result.gameId === challenge.gameId &&
    result.mode === challenge.mode &&
    challengeValue(challenge, result) >= challenge.target
  );
}

export interface StreakState {
  current: number;
  longest: number;
  lastPlayedKey: string | null;
}

/**
 * Kind streaks: playing on consecutive days grows the streak, and one rest day
 * in between is allowed. A longer break simply starts a fresh streak — no
 * penalties, no warnings.
 */
export const REST_DAYS_ALLOWED = 1;

export function updateStreak(prev: StreakState, todayKey: string): StreakState {
  if (prev.lastPlayedKey === null) {
    return { current: 1, longest: Math.max(prev.longest, 1), lastPlayedKey: todayKey };
  }
  const gap = daysBetween(prev.lastPlayedKey, todayKey);
  if (gap <= 0) return prev; // same day (or clock moved backwards)
  const current = gap <= REST_DAYS_ALLOWED + 1 ? prev.current + 1 : 1;
  return { current, longest: Math.max(prev.longest, current), lastPlayedKey: todayKey };
}

/** The streak still "counts" today if the last play is within the rest-day allowance. */
export function activeStreak(state: StreakState, todayKey: string): number {
  if (!state.lastPlayedKey) return 0;
  return daysBetween(state.lastPlayedKey, todayKey) <= REST_DAYS_ALLOWED + 1 ? state.current : 0;
}
