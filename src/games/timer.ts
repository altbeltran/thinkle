/**
 * Pure, pausable game clock. Time is measured from timestamps, not from counting
 * ticks, so it stays accurate even when the JS thread is busy or the app is paused.
 *
 * The clock can run faster than real time (`rate`), which Rush mode uses to make
 * the clock drain quicker as the player levels up. "Clock time" (elapsed/remaining)
 * follows the rate; "real time" (realElapsedMs) is what actually passed.
 */
export interface TimerState {
  /** `null` = count-up clock with no limit. */
  durationMs: number | null;
  /** Clock time accumulated before the current running segment. */
  accumulatedMs: number;
  /** Real time accumulated before the current running segment. */
  realMs: number;
  /** When the current running segment began, or null while paused/stopped. */
  startedAt: number | null;
  /** How fast the clock runs: 1 = real time, 1.5 = drains 50% faster. */
  rate: number;
}

export function createTimer(durationMs: number | null): TimerState {
  return { durationMs, accumulatedMs: 0, realMs: 0, startedAt: null, rate: 1 };
}

export function isRunning(timer: TimerState): boolean {
  return timer.startedAt !== null;
}

export function startTimer(timer: TimerState, now: number): TimerState {
  if (timer.startedAt !== null) return timer;
  return { ...timer, startedAt: now };
}

/** Folds the running segment into the totals (and keeps running if it was). */
function settle(timer: TimerState, now: number, keepRunning: boolean): TimerState {
  if (timer.startedAt === null) return timer;
  const real = Math.max(0, now - timer.startedAt);
  return {
    ...timer,
    accumulatedMs: timer.accumulatedMs + real * timer.rate,
    realMs: timer.realMs + real,
    startedAt: keepRunning ? now : null,
  };
}

export function pauseTimer(timer: TimerState, now: number): TimerState {
  return settle(timer, now, false);
}

/** Changes how fast the clock runs from `now` on; time already passed is unaffected. */
export function setTimerRate(timer: TimerState, rate: number, now: number): TimerState {
  if (rate <= 0 || rate === timer.rate) return timer;
  return { ...settle(timer, now, true), rate };
}

/**
 * Adds time to a timed clock. Count-up clocks are unchanged. With
 * `maxRemainingMs`, the clock is only topped up to that much time left.
 */
export function extendTimer(timer: TimerState, extraMs: number, now = 0, maxRemainingMs?: number): TimerState {
  if (timer.durationMs === null || extraMs <= 0) return timer;
  let add = extraMs;
  if (maxRemainingMs !== undefined) {
    add = Math.min(extraMs, Math.max(0, maxRemainingMs - (remainingMs(timer, now) ?? 0)));
    if (add <= 0) return timer;
  }
  return { ...timer, durationMs: timer.durationMs + add };
}

/** Takes time off a timed clock, but never leaves less than `minRemainingMs` (or less than it already had). */
export function shrinkTimer(timer: TimerState, lossMs: number, now: number, minRemainingMs = 0): TimerState {
  if (timer.durationMs === null || lossMs <= 0) return timer;
  const take = Math.min(lossMs, Math.max(0, (remainingMs(timer, now) ?? 0) - minRemainingMs));
  return take <= 0 ? timer : { ...timer, durationMs: timer.durationMs - take };
}

/** Clock time used so far (runs faster than real time when rate > 1). */
export function elapsedMs(timer: TimerState, now: number): number {
  const running = timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt) * timer.rate;
  const total = timer.accumulatedMs + running;
  return timer.durationMs === null ? total : Math.min(total, timer.durationMs);
}

/** Real time the clock has been running (pauses excluded). */
export function realElapsedMs(timer: TimerState, now: number): number {
  return timer.realMs + (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt));
}

export function remainingMs(timer: TimerState, now: number): number | null {
  if (timer.durationMs === null) return null;
  return Math.max(0, timer.durationMs - elapsedMs(timer, now));
}

export function isExpired(timer: TimerState, now: number): boolean {
  return timer.durationMs !== null && elapsedMs(timer, now) >= timer.durationMs;
}

/** "0:42" style label; rounds up so the clock shows 0:01 until it really ends. */
export function formatClock(ms: number, roundUp = true): string {
  const totalSeconds = roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
