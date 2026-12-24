import { useEffect, useRef, useState } from 'react';

import { useReduceMotion } from '@/hooks/useMotion';

const ROLL_MS = 800;

/**
 * A number that rolls to its new value instead of jumping. While `awake` is false it waits, so
 * what you earned in a game counts up once you're back to see it.
 */
export function useRollingNumber(value: number, awake: boolean): number {
  const reduceMotion = useReduceMotion();
  const [shown, setShown] = useState(value);
  const now = useRef(value);

  useEffect(() => {
    if (!awake || now.current === value) return;
    const from = now.current;
    const start = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const p = reduceMotion ? 1 : Math.min(1, (Date.now() - start) / ROLL_MS);
      now.current = Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3)));
      setShown(now.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, awake, reduceMotion]);

  return shown;
}
