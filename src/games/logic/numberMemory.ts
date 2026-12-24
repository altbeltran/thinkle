import { pick, randInt } from '../rng';
import type { Difficulty, Rng } from '../types';

/**
 * Digit Vault — a code flashes up, then hides; the player types it back, and every right
 * digit opens one lock. The code grows by one after a correct answer and shrinks by one
 * after a miss (never below the starting length), so it always stays within reach.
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

/** How long the sequence stays visible. */
export function showDurationMs(length: number, difficulty: Difficulty): number {
  const base = (700 + 450 * length) * SHOW_FACTOR[difficulty];
  return Math.round(base);
}

export function nextLength(current: number, wasCorrect: boolean, difficulty: Difficulty): number {
  const min = MEMORY_START_LENGTH[difficulty];
  if (wasCorrect) return Math.min(current + 1, MEMORY_MAX_LENGTH);
  return Math.max(current - 1, min);
}

/**
 * What a vault asks for:
 *  - "plain":   see the whole code, type it.
 *  - "flash":   the digits show up one at a time.
 *  - "reverse": type the code backwards.
 */
export type VaultTwist = 'plain' | 'flash' | 'reverse';

/** Vaults opened in a round before each twist joins in. */
const VAULT_UNLOCKS: Record<VaultTwist, number> = { plain: 0, flash: 2, reverse: 4 };

export function vaultTwist(opened: number, rng: Rng): VaultTwist {
  return pick(
    rng,
    (Object.keys(VAULT_UNLOCKS) as VaultTwist[]).filter((t) => opened >= VAULT_UNLOCKS[t]),
  );
}

/** Backwards is harder to hold on to, so those codes are one digit shorter. */
export function vaultLength(length: number, twist: VaultTwist): number {
  return twist === 'reverse' ? Math.max(3, length - 1) : length;
}

/** The digits in the order they must be typed. */
export function vaultAnswer(sequence: string, twist: VaultTwist): string {
  return twist === 'reverse' ? [...sequence].reverse().join('') : sequence;
}

/** How long each digit of a "flash" code stays up. */
export function flashStepMs(difficulty: Difficulty): number {
  return Math.round(620 * SHOW_FACTOR[difficulty]);
}

/** Wrong digits a vault forgives: the first one only uses up the spare key. */
export const SPARE_KEYS = 1;

export interface VaultState {
  /** Locks opened so far. */
  opened: number;
  /** Wrong digits typed so far. */
  slips: number;
}

export type VaultPress = 'click' | 'spare' | 'open' | 'jammed';

/** One digit typed: opens the next lock, uses the spare key, opens the vault, or jams it. */
export function pressDigit(
  answer: string,
  state: VaultState,
  digit: string,
): { state: VaultState; result: VaultPress } {
  if (answer[state.opened] === digit) {
    const opened = state.opened + 1;
    return { state: { ...state, opened }, result: opened === answer.length ? 'open' : 'click' };
  }
  const slips = state.slips + 1;
  return { state: { ...state, slips }, result: slips > SPARE_KEYS ? 'jammed' : 'spare' };
}

/** Bonus points grow with the code, with a little extra for a twist or for keeping the spare key. */
export function memoryBonus(length: number, twist: VaultTwist = 'plain', slips = 0): number {
  return length * 3 + { plain: 0, flash: 4, reverse: 8 }[twist] + (slips === 0 ? 3 : 0);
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
