import { describe, expect, it } from '@jest/globals';
import {
  createTimer,
  elapsedMs,
  extendTimer,
  formatClock,
  isExpired,
  isRunning,
  pauseTimer,
  remainingMs,
  shrinkTimer,
  startTimer,
} from '@/games/timer';

describe('game timer', () => {
  it('counts down from timestamps', () => {
    let t = createTimer(30_000);
    expect(remainingMs(t, 0)).toBe(30_000);
    t = startTimer(t, 1_000);
    expect(remainingMs(t, 11_000)).toBe(20_000);
    expect(isExpired(t, 30_999)).toBe(false);
    expect(isExpired(t, 31_000)).toBe(true);
    expect(remainingMs(t, 99_000)).toBe(0);
  });

  it('does not advance while paused (e.g. app in background)', () => {
    let t = startTimer(createTimer(60_000), 0);
    t = pauseTimer(t, 10_000);
    expect(isRunning(t)).toBe(false);
    // 5 minutes in the background
    expect(remainingMs(t, 310_000)).toBe(50_000);
    t = startTimer(t, 310_000);
    expect(remainingMs(t, 320_000)).toBe(40_000);
  });

  it('ignores double starts and double pauses', () => {
    let t = startTimer(createTimer(10_000), 0);
    const again = startTimer(t, 5_000);
    expect(again).toBe(t);
    t = pauseTimer(t, 2_000);
    expect(pauseTimer(t, 9_000)).toBe(t);
    expect(elapsedMs(t, 9_000)).toBe(2_000);
  });

  it('counts up without limit in practice mode', () => {
    const t = startTimer(createTimer(null), 0);
    expect(remainingMs(t, 1_000_000)).toBeNull();
    expect(isExpired(t, 1_000_000)).toBe(false);
    expect(elapsedMs(t, 1_000_000)).toBe(1_000_000);
  });

  it('is robust to the clock moving backwards', () => {
    const t = startTimer(createTimer(10_000), 5_000);
    expect(elapsedMs(t, 1_000)).toBe(0);
  });

  it('loses time to an attack, but never below the time it must leave', () => {
    const t = startTimer(createTimer(20_000), 0);
    const hit = shrinkTimer(t, 4_000, 5_000, 3_000);
    expect(remainingMs(hit, 5_000)).toBe(11_000);
    expect(elapsedMs(hit, 5_000)).toBe(5_000); // time played is unchanged
    expect(remainingMs(shrinkTimer(t, 4_000, 15_000, 3_000), 15_000)).toBe(3_000);
    expect(shrinkTimer(t, 4_000, 18_000, 3_000)).toBe(t); // only 2 s left: nothing to take
    expect(shrinkTimer(createTimer(null), 4_000, 0)).toEqual(createTimer(null));
  });

  it('formats the clock', () => {
    expect(formatClock(30_000)).toBe('0:30');
    expect(formatClock(200)).toBe('0:01');
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65_000)).toBe('1:05');
    expect(formatClock(1_900, false)).toBe('0:01');
  });

  it('adds bonus time to timed clocks only', () => {
    let t = startTimer(createTimer(10000), 0);
    expect(remainingMs(t, 9000)).toBe(1000);
    t = extendTimer(t, 3000);
    expect(remainingMs(t, 9000)).toBe(4000);
    expect(isExpired(t, 12000)).toBe(false);
    expect(isExpired(t, 13000)).toBe(true);
    const practice = extendTimer(createTimer(null), 3000);
    expect(practice.durationMs).toBeNull();
    expect(extendTimer(t, -100)).toBe(t);
  });
});
