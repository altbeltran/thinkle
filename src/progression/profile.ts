import { isRecordMode, type GameId, type GameMode, type RecordMode, type SessionResult } from '@/games/types';
import { newlyUnlocked, type AchievementDef } from './achievements';
import {
  CHALLENGE_BONUS_XP,
  WORKOUT_BONUS_XP,
  dailyChallenge,
  dailyWorkout,
  dateKey,
  isChallengeMet,
  shiftDateKey,
  updateStreak,
  type StreakState,
} from './daily';
import { levelFromXp } from './levels';
import type { MonsterId } from '@/monsters/catalog';
import type { Amounts } from '@/world/resources';
import { xpForSession } from './xp';

export interface GameStats {
  plays: number;
  totalCorrect: number;
  totalAttempts: number;
  /** Personal bests are only recorded for timed rounds. */
  bestScore: Record<RecordMode, number>;
  bestStreak: number;
  bestReactionMs?: number;
  longestSequence?: number;
  lastPlayedAt?: number;
}

export interface HistoryEntry {
  gameId: GameId;
  mode: GameMode;
  difficulty: SessionResult['difficulty'];
  score: number;
  accuracy: number;
  xp: number;
  finishedAt: number;
}

export interface DailyProgress {
  dateKey: string;
  workoutDone: GameId[];
  workoutBonusClaimed: boolean;
  challengeDone: boolean;
}

export interface Profile {
  xp: number;
  totalGames: number;
  practiceGames: number;
  workoutsCompleted: number;
  challengesCompleted: number;
  stats: Partial<Record<GameId, GameStats>>;
  history: HistoryEntry[];
  unlocked: Record<string, number>;
  streak: StreakState;
  daily: DailyProgress;
  /** XP per calendar day, for the weekly chart (last 14 days kept). */
  dailyXp: Record<string, number>;
}

export const HISTORY_LIMIT = 60;
export const DAILY_XP_DAYS = 14;

export function emptyProfile(): Profile {
  return {
    xp: 0,
    totalGames: 0,
    practiceGames: 0,
    workoutsCompleted: 0,
    challengesCompleted: 0,
    stats: {},
    history: [],
    unlocked: {},
    streak: { current: 0, longest: 0, lastPlayedKey: null },
    daily: { dateKey: '', workoutDone: [], workoutBonusClaimed: false, challengeDone: false },
    dailyXp: {},
  };
}

export function emptyStats(): GameStats {
  return { plays: 0, totalCorrect: 0, totalAttempts: 0, bestScore: { timed30: 0, timed60: 0, rush: 0 }, bestStreak: 0 };
}

/** Daily progress for `key`, starting fresh when the day has changed. */
export function dailyFor(profile: Profile, key: string): DailyProgress {
  if (profile.daily.dateKey === key) return profile.daily;
  return { dateKey: key, workoutDone: [], workoutBonusClaimed: false, challengeDone: false };
}

export interface SessionOutcome {
  xpEarned: number;
  sessionXp: number;
  workoutBonusXp: number;
  challengeBonusXp: number;
  levelBefore: number;
  levelAfter: number;
  isNewBest: boolean;
  previousBest: number;
  workoutCompletedNow: boolean;
  challengeCompletedNow: boolean;
  unlocked: AchievementDef[];
  /** What the round added to the village. Set once the round has been saved. */
  earned?: Amounts;
  /** How many village quests the round finished. */
  questsFinished?: number;
  /** Creatures the round made free, and those who are now a good enough friend to grow. */
  joined?: MonsterId[];
  closer?: MonsterId[];
}

function trimDailyXp(map: Record<string, number>, todayKey: string): Record<string, number> {
  const oldest = shiftDateKey(todayKey, -(DAILY_XP_DAYS - 1));
  return Object.fromEntries(Object.entries(map).filter(([k]) => k >= oldest));
}

/**
 * Pure state transition: records a finished round and returns the new profile
 * plus everything the results screen needs to celebrate.
 */
export function applySession(
  profile: Profile,
  result: SessionResult,
  now: Date,
): { profile: Profile; outcome: SessionOutcome } {
  const todayKey = dateKey(now);
  const levelBefore = levelFromXp(profile.xp).level;

  // Per-game stats and personal best.
  const prevStats = profile.stats[result.gameId] ?? emptyStats();
  const recorded = isRecordMode(result.mode);
  // `?? 0`: profiles saved before Rush existed have no Rush best yet.
  const previousBest = recorded ? (prevStats.bestScore[result.mode as RecordMode] ?? 0) : 0;
  const isNewBest = recorded && result.attempts > 0 && result.score > previousBest;
  const stats: GameStats = {
    plays: prevStats.plays + 1,
    totalCorrect: prevStats.totalCorrect + result.correct,
    totalAttempts: prevStats.totalAttempts + result.attempts,
    bestScore: isNewBest ? { ...prevStats.bestScore, [result.mode]: result.score } : prevStats.bestScore,
    bestStreak: Math.max(prevStats.bestStreak, result.bestStreak),
    bestReactionMs:
      result.avgReactionMs !== undefined && result.correct >= 3
        ? Math.min(prevStats.bestReactionMs ?? Infinity, result.avgReactionMs)
        : prevStats.bestReactionMs,
    longestSequence: Math.max(prevStats.longestSequence ?? 0, result.longestSequence ?? 0) || undefined,
    lastPlayedAt: result.finishedAt,
  };

  // Daily workout + challenge (only rounds with answers count).
  const played = result.attempts > 0;
  let daily = dailyFor(profile, todayKey);
  const workout = dailyWorkout(todayKey);
  let workoutBonusXp = 0;
  let workoutCompletedNow = false;
  if (played && workout.includes(result.gameId) && !daily.workoutDone.includes(result.gameId)) {
    daily = { ...daily, workoutDone: [...daily.workoutDone, result.gameId] };
  }
  if (!daily.workoutBonusClaimed && workout.every((id) => daily.workoutDone.includes(id))) {
    daily = { ...daily, workoutBonusClaimed: true };
    workoutBonusXp = WORKOUT_BONUS_XP;
    workoutCompletedNow = true;
  }
  let challengeBonusXp = 0;
  let challengeCompletedNow = false;
  if (!daily.challengeDone && isChallengeMet(dailyChallenge(todayKey), result)) {
    daily = { ...daily, challengeDone: true };
    challengeBonusXp = CHALLENGE_BONUS_XP;
    challengeCompletedNow = true;
  }

  const sessionXp = xpForSession(result);
  const xpEarned = sessionXp + workoutBonusXp + challengeBonusXp;
  const xp = profile.xp + xpEarned;
  const streak = played ? updateStreak(profile.streak, todayKey) : profile.streak;

  const history: HistoryEntry[] = [
    {
      gameId: result.gameId,
      mode: result.mode,
      difficulty: result.difficulty,
      score: result.score,
      accuracy: result.accuracy,
      xp: xpEarned,
      finishedAt: result.finishedAt,
    },
    ...profile.history,
  ].slice(0, HISTORY_LIMIT);

  const next: Profile = {
    ...profile,
    xp,
    totalGames: profile.totalGames + 1,
    practiceGames: profile.practiceGames + (result.mode === 'practice' ? 1 : 0),
    workoutsCompleted: profile.workoutsCompleted + (workoutCompletedNow ? 1 : 0),
    challengesCompleted: profile.challengesCompleted + (challengeCompletedNow ? 1 : 0),
    stats: { ...profile.stats, [result.gameId]: stats },
    history,
    streak,
    daily,
    dailyXp: trimDailyXp({ ...profile.dailyXp, [todayKey]: (profile.dailyXp[todayKey] ?? 0) + xpEarned }, todayKey),
  };

  const levelAfter = levelFromXp(xp).level;
  const unlocked = newlyUnlocked(
    {
      totalGames: next.totalGames,
      gamesTried: Object.keys(next.stats) as GameId[],
      level: levelAfter,
      dayStreak: streak.current,
      workoutsCompleted: next.workoutsCompleted,
      challengesCompleted: next.challengesCompleted,
      result,
    },
    profile.unlocked,
  );
  if (unlocked.length) {
    next.unlocked = { ...profile.unlocked, ...Object.fromEntries(unlocked.map((a) => [a.id, result.finishedAt])) };
  }

  return {
    profile: next,
    outcome: {
      xpEarned,
      sessionXp,
      workoutBonusXp,
      challengeBonusXp,
      levelBefore,
      levelAfter,
      isNewBest,
      previousBest,
      workoutCompletedNow,
      challengeCompletedNow,
      unlocked,
    },
  };
}

/** The outcome shown for a round with no answers: nothing is saved, so nothing changes. */
export function noOutcome(xp: number): SessionOutcome {
  const level = levelFromXp(xp).level;
  return {
    xpEarned: 0,
    sessionXp: 0,
    workoutBonusXp: 0,
    challengeBonusXp: 0,
    levelBefore: level,
    levelAfter: level,
    isNewBest: false,
    previousBest: 0,
    workoutCompletedNow: false,
    challengeCompletedNow: false,
    unlocked: [],
  };
}
