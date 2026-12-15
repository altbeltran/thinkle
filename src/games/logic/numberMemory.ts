import { randInt } from '../rng';
import type { Difficulty, Rng } from '../types';

/**
 * Digit Vault — a sequence flashes up, then hides; the player types it back.
 * The sequence grows by one after a correct answer and shrinks by one after a
 * miss (never below the starting length), so it always stays within reach.
 */
export const MEMORY_START_LENGTH: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };
export const MEMORY_MAX_LENGTH = 12;
const SHOW_FACTOR: Record<Difficulty, number> = { easy: 1.25, medium: 1, hard: 0.8 };

export function generateSequence(length: number, rng: Rng): string {
  let out = '';
  while (out.length < length) {
    const digit = String(randInt(rng, 0, 9));
    // Avoid three identical digits in a row — they are confusing to read.
    if (out.length >= 2 && out[out.length - 1] === digit && out[out.length - 2] === digit) continue;
    out += digit;
  }
  return out;
}

/** How long the sequence stays visible. Practice mode gets extra time. */
export function showDurationMs(length: number, difficulty: Difficulty, practice = false): number {
  const base = (700 + 450 * length) * SHOW_FACTOR[difficulty];
  return Math.round(practice ? base * 1.5 : base);
}

export function nextLength(current: number, wasCorrect: boolean, difficulty: Difficulty): number {
  const min = MEMORY_START_LENGTH[difficulty];
  if (wasCorrect) return Math.min(current + 1, MEMORY_MAX_LENGTH);
  return Math.max(current - 1, min);
}

export function checkSequence(input: string, sequence: string): boolean {
  return input.trim() === sequence;
}

/** Bonus points grow with sequence length. */
export function memoryBonus(length: number): number {
  return length * 3;
}

/**
 * Splits a number into easy-to-remember chunks, like a phone number:
 * groups of three, with a lone leftover digit avoided by ending in two pairs.
 * "1234" → ["12","34"], "1234567" → ["123","45","67"].
 */
export function chunkDigits(sequence: string): string[] {
  const sizes: number[] = [];
  let left = sequence.length;
  if (left <= 3) return sequence ? [sequence] : [];
  while (left > 0) {
    if (left === 4) {
      sizes.push(2, 2);
      left = 0;
    } else if (left <= 3) {
      sizes.push(left);
      left = 0;
    } else {
      sizes.push(3);
      left -= 3;
    }
  }
  const out: string[] = [];
  let i = 0;
  for (const n of sizes) {
    out.push(sequence.slice(i, i + n));
    i += n;
  }
  return out;
}
