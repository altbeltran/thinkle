import { describe, expect, it } from '@jest/globals';
import type { SessionResult } from '@/games/types';
import { ACHIEVEMENTS, newlyUnlocked } from '@/progression/achievements';
import {
  CHALLENGE_BONUS_XP,
  WORKOUT_BONUS_XP,
  activeStreak,
  dailyChallenge,
  dailyWorkout,
  dateKey,
  daysBetween,
  isChallengeMet,
  shiftDateKey,
  updateStreak,
} from '@/progression/daily';
import { levelFromXp, xpToReach } from '@/progression/levels';
import { HISTORY_LIMIT, applySession, emptyProfile } from '@/progression/profile';
import { TIMED_XP_CAP, xpForSession } from '@/progression/xp';

function result(overrides: Partial<SessionResult> = {}): SessionResult {
  return {
    gameId: 'math-rush',
    mode: 'timed60',
    difficulty: 'easy',
    score: 100,
    correct: 8,
    attempts: 10,
    accuracy: 80,
    bestStreak: 4,
    durationMs: 60_000,
    finishedAt: new Date(2026, 11, 14, 10).getTime(),
    ...overrides,
  };
}

const DAY = new Date(2026, 11, 14, 10);

describe('levels', () => {
  it('uses a gentle growing curve', () => {
    expect(xpToReach(1)).toBe(0);
    expect(xpToReach(2)).toBe(100);
    expect(xpToReach(3)).toBe(300);
    expect(xpToReach(4)).toBe(600);
  });

  it('computes level and progress from XP', () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, title: 'Curious Spark', progress: 0, xpToNext: 100 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    const mid = levelFromXp(200);
    expect(mid.level).toBe(2);
    expect(mid.progress).toBeCloseTo(0.5);
    expect(levelFromXp(1_000_000).title).toBe('Genius Galaxy');
    expect(levelFromXp(-5).level).toBe(1);
  });
});

describe('xp', () => {
  it('rewards any attempt and caps rewards', () => {
    expect(xpForSession({ mode: 'timed60', correct: 0, attempts: 0, accuracy: 0 })).toBe(0);
    expect(xpForSession({ mode: 'timed60', correct: 0, attempts: 3, accuracy: 0 })).toBe(10);
    expect(xpForSession({ mode: 'timed60', correct: 8, attempts: 10, accuracy: 80 })).toBe(36);
    expect(xpForSession({ mode: 'timed60', correct: 500, attempts: 500, accuracy: 100 })).toBe(TIMED_XP_CAP);
    expect(xpForSession({ mode: 'rush', correct: 500, attempts: 500, accuracy: 100 })).toBe(TIMED_XP_CAP);
  });
});

describe('dates and daily content', () => {
  it('handles date keys across months', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('picks the same 3 distinct workout games for a given day', () => {
    const w = dailyWorkout('2026-12-14');
    expect(w).toHaveLength(3);
    expect(new Set(w).size).toBe(3);
    expect(dailyWorkout('2026-12-14')).toEqual(w);
  });

  it('builds a reachable daily challenge and checks it', () => {
    const c = dailyChallenge('2026-12-14');
    expect(c.target).toBeGreaterThan(0);
    expect(c.description.length).toBeGreaterThan(10);
    const winning = result({
      gameId: c.gameId,
      mode: c.mode,
      correct: 999,
      score: 99_999,
      bestStreak: 999,
      attempts: 999,
    });
    expect(isChallengeMet(c, winning)).toBe(true);
    expect(isChallengeMet(c, { ...winning, mode: 'practice' })).toBe(false);
    expect(isChallengeMet(c, { ...winning, correct: 0, score: 0, bestStreak: 0 })).toBe(false);
  });
});

describe('kind streaks', () => {
  const start = { current: 0, longest: 0, lastPlayedKey: null };

  it('starts, holds on the same day and grows on the next day', () => {
    let s = updateStreak(start, '2026-12-01');
    expect(s.current).toBe(1);
    expect(updateStreak(s, '2026-12-01')).toBe(s);
    s = updateStreak(s, '2026-12-02');
    expect(s.current).toBe(2);
  });

  it('allows one rest day without breaking the streak', () => {
    let s = updateStreak(start, '2026-12-01');
    s = updateStreak(s, '2026-12-03');
    expect(s.current).toBe(2);
  });

  it('quietly starts fresh after a longer break and keeps the longest', () => {
    let s = updateStreak(start, '2026-12-01');
    s = updateStreak(s, '2026-12-02');
    s = updateStreak(s, '2026-12-10');
    expect(s).toEqual({ current: 1, longest: 2, lastPlayedKey: '2026-12-10' });
    expect(activeStreak(s, '2026-12-11')).toBe(1);
    expect(activeStreak(s, '2026-12-20')).toBe(0);
  });
});

describe('applySession', () => {
  it('records stats, history, XP and a personal best', () => {
    const { profile, outcome } = applySession(emptyProfile(), result(), DAY);
    expect(profile.totalGames).toBe(1);
    expect(profile.stats['math-rush']).toMatchObject({ plays: 1, totalCorrect: 8, totalAttempts: 10 });
    expect(profile.stats['math-rush']!.bestScore.timed60).toBe(100);
    expect(outcome.isNewBest).toBe(true);
    expect(outcome.previousBest).toBe(0);
    expect(profile.xp).toBe(outcome.xpEarned);
    expect(profile.history).toHaveLength(1);
    expect(profile.streak.current).toBe(1);
    expect(profile.dailyXp[dateKey(DAY)]).toBe(outcome.xpEarned);
    expect(outcome.unlocked.map((a) => a.id)).toContain('first-game');
  });

  it('does not set personal bests for an old saved practice round', () => {
    const { outcome } = applySession(emptyProfile(), result({ mode: 'practice' }), DAY);
    expect(outcome.isNewBest).toBe(false);
  });

  it('awards Brave Brain for a Rush on Hard only', () => {
    const easy = applySession(emptyProfile(), result({ mode: 'rush', difficulty: 'easy' }), DAY);
    expect(easy.outcome.unlocked.map((a) => a.id)).not.toContain('practice');
    const hard = applySession(emptyProfile(), result({ mode: 'rush', difficulty: 'hard' }), DAY);
    expect(hard.outcome.unlocked.map((a) => a.id)).toContain('practice');
  });

  it('records a first Rush best on a profile saved before Rush existed', () => {
    const { profile: first } = applySession(emptyProfile(), result({ mode: 'timed30', score: 50 }), DAY);
    // Simulate old saved data with no Rush entry.
    const old = structuredClone(first);
    delete (old.stats['math-rush']!.bestScore as Partial<Record<string, number>>).rush;
    const { profile, outcome } = applySession(old, result({ mode: 'rush', score: 80 }), DAY);
    expect(outcome.isNewBest).toBe(true);
    expect(outcome.previousBest).toBe(0);
    expect(profile.stats['math-rush']!.bestScore).toMatchObject({ timed30: 50, rush: 80 });
  });

  it('only beats a best with a higher score', () => {
    let p = applySession(emptyProfile(), result({ score: 200 }), DAY).profile;
    const lower = applySession(p, result({ score: 150 }), DAY);
    expect(lower.outcome.isNewBest).toBe(false);
    expect(lower.profile.stats['math-rush']!.bestScore.timed60).toBe(200);
    p = lower.profile;
    const higher = applySession(p, result({ score: 250 }), DAY);
    expect(higher.outcome.isNewBest).toBe(true);
    expect(higher.outcome.previousBest).toBe(200);
  });

  it('completes the daily workout once and pays the bonus once', () => {
    const key = dateKey(DAY);
    const workout = dailyWorkout(key);
    let p = emptyProfile();
    let bonusCount = 0;
    for (const gameId of [...workout, ...workout]) {
      const r = applySession(p, result({ gameId, mode: 'rush' }), DAY);
      p = r.profile;
      if (r.outcome.workoutCompletedNow) {
        bonusCount++;
        expect(r.outcome.workoutBonusXp).toBe(WORKOUT_BONUS_XP);
      }
    }
    expect(bonusCount).toBe(1);
    expect(p.workoutsCompleted).toBe(1);
    expect(p.daily.workoutDone.sort()).toEqual([...workout].sort());
  });

  it('completes the daily challenge once', () => {
    const c = dailyChallenge(dateKey(DAY));
    const win = result({
      gameId: c.gameId,
      mode: c.mode,
      correct: 999,
      attempts: 999,
      score: 99_999,
      bestStreak: 999,
      accuracy: 100,
    });
    const first = applySession(emptyProfile(), win, DAY);
    expect(first.outcome.challengeCompletedNow).toBe(true);
    expect(first.outcome.challengeBonusXp).toBe(CHALLENGE_BONUS_XP);
    const second = applySession(first.profile, win, DAY);
    expect(second.outcome.challengeCompletedNow).toBe(false);
  });

  it('resets daily progress on a new day', () => {
    const p = applySession(emptyProfile(), result(), DAY).profile;
    const next = applySession(p, result(), new Date(2026, 11, 15, 9)).profile;
    expect(next.daily.dateKey).toBe('2026-12-15');
    expect(next.streak.current).toBe(2);
  });

  it('does not count empty rounds toward streaks or workouts', () => {
    const { profile, outcome } = applySession(
      emptyProfile(),
      result({ attempts: 0, correct: 0, score: 0, accuracy: 0 }),
      DAY,
    );
    expect(profile.streak.current).toBe(0);
    expect(profile.daily.workoutDone).toEqual([]);
    expect(outcome.sessionXp).toBe(0);
    expect(outcome.isNewBest).toBe(false);
  });

  it('caps history length', () => {
    let p = emptyProfile();
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) p = applySession(p, result({ finishedAt: i }), DAY).profile;
    expect(p.history).toHaveLength(HISTORY_LIMIT);
    expect(p.history[0].finishedAt).toBe(HISTORY_LIMIT + 9);
  });

  it('detects level-ups', () => {
    const p = { ...emptyProfile(), xp: 95 };
    const { outcome } = applySession(p, result(), DAY);
    expect(outcome.levelBefore).toBe(1);
    expect(outcome.levelAfter).toBe(2);
  });
});

describe('achievements', () => {
  it('has unique ids', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('never re-unlocks an achievement', () => {
    const ctx = {
      totalGames: 1,
      practiceGames: 0,
      gamesTried: [],
      level: 1,
      dayStreak: 1,
      workoutsCompleted: 0,
      challengesCompleted: 0,
      result: result(),
    };
    expect(newlyUnlocked(ctx, {}).map((a) => a.id)).toEqual(['first-game']);
    expect(newlyUnlocked(ctx, { 'first-game': 1 })).toEqual([]);
  });

  it('unlocks skill achievements from a single great round', () => {
    const ctx = {
      totalGames: 1,
      practiceGames: 0,
      gamesTried: [],
      level: 1,
      dayStreak: 1,
      workoutsCompleted: 0,
      challengesCompleted: 0,
      result: result({ correct: 30, attempts: 30, bestStreak: 30 }),
    };
    const ids = newlyUnlocked(ctx, {}).map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['perfect', 'streak-10', 'streak-25', 'math-30']));
  });
});
