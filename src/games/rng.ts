import type { Rng } from './types';

/** Deterministic PRNG (mulberry32) so tests and daily content are reproducible. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const defaultRng: Rng = Math.random;

/** Integer in [min, max], inclusive. */
export function randInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Picks `count` distinct items. */
export function sample<T>(rng: Rng, items: readonly T[], count: number): T[] {
  return shuffle(rng, items).slice(0, Math.min(count, items.length));
}

/** Simple string hash used to seed daily content from a date key. */
export function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Builds numeric distractors close to the answer, all distinct and (optionally) non-negative.
 */
export function numericOptions(
  rng: Rng,
  answer: number,
  count: number,
  spread: number,
  allowNegative = false,
): number[] {
  const values = new Set<number>([answer]);
  let guard = 0;
  while (values.size < count && guard < 200) {
    guard++;
    const offset = randInt(rng, 1, Math.max(2, spread)) * (rng() < 0.5 ? -1 : 1);
    const candidate = answer + offset;
    if (!allowNegative && candidate < 0) continue;
    values.add(candidate);
  }
  // Fallback for tiny spreads: walk upward until we have enough.
  let step = 1;
  while (values.size < count) {
    values.add(answer + spread + step);
    step++;
  }
  return shuffle(rng, [...values]);
}
