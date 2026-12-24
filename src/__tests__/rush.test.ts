import { describe, expect, it } from '@jest/globals';

import {
  RUSH_MAX_MS,
  RUSH_MAX_RATE,
  RUSH_MIN_REFILL_SHARE,
  RUSH_START_MS,
  formatRate,
  rushDrainRate,
  rushMaxMs,
  RUSH_WATCH_MS,
  rushRefillMs,
  rushRefillShare,
} from '@/games/rush';
import {
  createTimer,
  elapsedMs,
  extendTimer,
  isExpired,
  pauseTimer,
  realElapsedMs,
  remainingMs,
  setTimerRate,
  startTimer,
} from '@/games/timer';
import { MODE_DURATION_MS } from '@/games/types';

describe('Rush rules', () => {
  it('starts with the advertised time', () => {
    expect(MODE_DURATION_MS.rush).toBe(RUSH_START_MS);
    expect(RUSH_MAX_MS).toBeGreaterThan(RUSH_START_MS);
  });

  it('drains faster every 6 right answers, from real time up to 2×', () => {
    expect(rushDrainRate(0)).toBe(1);
    expect(rushDrainRate(5)).toBe(1);
    expect(rushDrainRate(6)).toBeCloseTo(1.12);
    expect(rushDrainRate(24)).toBeCloseTo(1.48);
    expect(rushDrainRate(30)).toBeGreaterThan(rushDrainRate(24));
    expect(rushDrainRate(10_000)).toBe(RUSH_MAX_RATE);
    expect(rushDrainRate(-4)).toBe(1);
    expect(formatRate(1.12)).toBe('1.1×');
  });

  it('refills more for games whose answers take longer', () => {
    expect(rushRefillMs('pattern-logic')).toBeGreaterThan(rushRefillMs('color-match'));
    expect(rushRefillMs('number-memory', { sequenceLength: 8 })).toBeGreaterThan(
      rushRefillMs('number-memory', { sequenceLength: 3 }),
    );
    expect(rushRefillMs('number-memory')).toBe(rushRefillMs('number-memory', { sequenceLength: 3 }));
  });

  it('refills a little more for answers that take several taps', () => {
    expect(rushRefillMs('color-match', { taps: 4 })).toBeGreaterThan(rushRefillMs('color-match', { taps: 1 }));
    expect(rushRefillMs('color-match', { taps: 1 })).toBe(rushRefillMs('color-match'));
  });

  it('shrinks refills as the run goes on, down to a floor', () => {
    expect(rushRefillShare(0)).toBe(1);
    expect(rushRefillShare(4)).toBe(1);
    expect(rushRefillShare(5)).toBe(0.9);
    expect(rushRefillShare(10)).toBe(0.81);
    expect(rushRefillShare(10_000)).toBe(RUSH_MIN_REFILL_SHARE);
    const early = rushRefillMs('math-rush', { correctSoFar: 0 });
    const late = rushRefillMs('math-rush', { correctSoFar: 30 });
    expect(late).toBeLessThan(early * 0.6);
    // Never shrinks to nothing.
    expect(rushRefillMs('math-rush', { correctSoFar: 10_000 })).toBeGreaterThan(0);
  });

  it('refills less and holds less time on harder difficulties', () => {
    const at = (difficulty: 'easy' | 'medium' | 'hard') => rushRefillMs('stroop', { difficulty });
    expect(at('easy')).toBeGreaterThan(at('medium'));
    expect(at('medium')).toBeGreaterThan(at('hard'));
    expect(rushMaxMs('easy')).toBe(RUSH_MAX_MS);
    expect(rushMaxMs('easy')).toBeGreaterThan(rushMaxMs('hard'));
    expect(rushMaxMs('hard')).toBeGreaterThanOrEqual(RUSH_START_MS);
  });

  it('eventually refills less than the clock drains for even a very fast player', () => {
    // A player answering a Hue Hunt question every 0.8 s of real time, deep into a run.
    const realMsPerAnswer = 800;
    const correct = 200;
    const clockSpent = realMsPerAnswer * rushDrainRate(correct);
    expect(rushRefillMs('color-match', { correctSoFar: correct, difficulty: 'easy' })).toBeLessThan(clockSpent);
  });
});

describe('clock speed', () => {
  it('runs the clock faster than real time after a rate change', () => {
    let t = startTimer(createTimer(10_000), 0);
    t = setTimerRate(t, 2, 1000); // 1 s at 1×
    expect(elapsedMs(t, 1000)).toBe(1000);
    expect(elapsedMs(t, 2000)).toBe(3000); // +1 s real at 2× = +2 s clock
    expect(realElapsedMs(t, 2000)).toBe(2000);
    expect(remainingMs(t, 2000)).toBe(7000);
    expect(isExpired(t, 5500)).toBe(true); // 1000 + 4500*2 = 10000
  });

  it('keeps time correct across pauses at a faster rate', () => {
    let t = setTimerRate(startTimer(createTimer(10_000), 0), 1.5, 0);
    t = pauseTimer(t, 2000); // 3 s clock, 2 s real
    expect(elapsedMs(t, 9999)).toBe(3000);
    expect(realElapsedMs(t, 9999)).toBe(2000);
    t = startTimer(t, 10_000);
    expect(elapsedMs(t, 12_000)).toBe(6000);
    expect(realElapsedMs(t, 12_000)).toBe(4000);
  });

  it('ignores invalid or unchanged rates', () => {
    const t = startTimer(createTimer(10_000), 0);
    expect(setTimerRate(t, 0, 500)).toBe(t);
    expect(setTimerRate(t, 1, 500)).toBe(t);
  });

  it('tops the clock up to a cap but never beyond it', () => {
    let t = startTimer(createTimer(RUSH_START_MS), 0);
    // 14 s left at 1 s: +5 s is capped to reach 20 s left.
    t = extendTimer(t, 5000, 1000, RUSH_MAX_MS);
    expect(remainingMs(t, 1000)).toBe(19_000);
    t = extendTimer(t, 5000, 1000, RUSH_MAX_MS);
    expect(remainingMs(t, 1000)).toBe(RUSH_MAX_MS);
    const full = extendTimer(t, 5000, 1000, RUSH_MAX_MS);
    expect(full).toBe(t);
  });

  it('always gives back the time Star Snap spends showing the stars', () => {
    const early = rushRefillMs('reaction-rush', { sequenceLength: 3 });
    const late = rushRefillMs('reaction-rush', { sequenceLength: 3, correctSoFar: 200 });
    expect(late).toBeLessThan(early);
    // The smallest refill still covers the watching, on top of its share for thinking.
    expect(late).toBeGreaterThan(RUSH_WATCH_MS + 1000);
  });
});
