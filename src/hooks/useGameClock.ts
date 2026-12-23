import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  createTimer,
  elapsedMs,
  extendTimer,
  isExpired,
  pauseTimer,
  realElapsedMs,
  remainingMs,
  setTimerRate,
  shrinkTimer,
  startTimer,
  type TimerState,
} from '@/games/timer';

const TICK_MS = 200;

export interface GameClock {
  /** Remaining ms for timed rounds; null for an untimed clock. */
  remaining: number | null;
  elapsed: number;
  running: boolean;
  start: () => void;
  pause: () => void;
  /** How fast the clock drains (1 = real time). */
  rate: number;
  /** Stops for good and returns the real time played, in ms. */
  stop: () => number;
  /** Adds time to a timed round, optionally only up to `maxRemainingMs` left (ignored once finished). */
  addTime: (ms: number, maxRemainingMs?: number) => number;
  /** Takes time off a timed round, always leaving at least `minRemainingMs`. Returns the time taken. */
  removeTime: (ms: number, minRemainingMs?: number) => number;
  /** Speeds the clock up (or down) from now on. */
  setRate: (rate: number) => void;
}

interface Snapshot {
  timer: TimerState;
  now: number;
}

/**
 * Wraps the pure timer with React state. It:
 *  - ticks a few times a second (cheap on budget Android devices),
 *  - pauses automatically when the app goes to the background,
 *  - calls `onExpire` exactly once,
 *  - calls `onTick` with the elapsed time on every tick while running,
 *  - stops ticking on unmount, so timers never leak after leaving a game.
 */
export function useGameClock(
  durationMs: number | null,
  onExpire: () => void,
  onBackground?: () => void,
  onTick?: (elapsedMs: number) => void,
): GameClock {
  const timerRef = useRef<TimerState>(createTimer(durationMs));
  const finished = useRef(false);
  const onExpireRef = useRef(onExpire);
  const onBackgroundRef = useRef(onBackground);
  const onTickRef = useRef(onTick);
  useEffect(() => {
    onExpireRef.current = onExpire;
    onBackgroundRef.current = onBackground;
    onTickRef.current = onTick;
  });

  const [snap, setSnap] = useState<Snapshot>(() => ({ timer: createTimer(durationMs), now: Date.now() }));

  const commit = useCallback((timer: TimerState, now: number) => {
    timerRef.current = timer;
    setSnap({ timer, now });
  }, []);

  const start = useCallback(() => {
    if (finished.current) return;
    const now = Date.now();
    commit(startTimer(timerRef.current, now), now);
  }, [commit]);

  const pause = useCallback(() => {
    const now = Date.now();
    commit(pauseTimer(timerRef.current, now), now);
  }, [commit]);

  const stop = useCallback(() => {
    const now = Date.now();
    const timer = pauseTimer(timerRef.current, now);
    finished.current = true;
    commit(timer, now);
    return realElapsedMs(timer, now);
  }, [commit]);

  const addTime = useCallback(
    (ms: number, maxRemainingMs?: number) => {
      if (finished.current) return 0;
      const now = Date.now();
      const before = timerRef.current;
      const after = extendTimer(before, ms, now, maxRemainingMs);
      commit(after, now);
      return (after.durationMs ?? 0) - (before.durationMs ?? 0);
    },
    [commit],
  );

  const removeTime = useCallback(
    (ms: number, minRemainingMs?: number) => {
      if (finished.current) return 0;
      const now = Date.now();
      const before = timerRef.current;
      const after = shrinkTimer(before, ms, now, minRemainingMs);
      commit(after, now);
      return (before.durationMs ?? 0) - (after.durationMs ?? 0);
    },
    [commit],
  );

  const setRate = useCallback(
    (rate: number) => {
      if (finished.current) return;
      const now = Date.now();
      commit(setTimerRate(timerRef.current, rate, now), now);
    },
    [commit],
  );

  const running = snap.timer.startedAt !== null;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const now = Date.now();
      if (!finished.current && isExpired(timerRef.current, now)) {
        finished.current = true;
        commit(pauseTimer(timerRef.current, now), now);
        onExpireRef.current();
        return;
      }
      setSnap({ timer: timerRef.current, now });
      onTickRef.current?.(elapsedMs(timerRef.current, now));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running, commit]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && timerRef.current.startedAt !== null) {
        const now = Date.now();
        commit(pauseTimer(timerRef.current, now), now);
        onBackgroundRef.current?.();
      }
    });
    return () => sub.remove();
  }, [commit]);

  return {
    remaining: remainingMs(snap.timer, snap.now),
    elapsed: elapsedMs(snap.timer, snap.now),
    running,
    rate: snap.timer.rate,
    start,
    pause,
    stop,
    addTime,
    removeTime,
    setRate,
  };
}
