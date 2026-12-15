import { colorsFor, getColor, type GameColor } from '../colors';
import { pick, sample, shuffle } from '../rng';
import { stageFor } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

/**
 * Ink Trick — a color word is printed in a (usually different) ink color.
 * The player names the INK color. The longer they keep answering right, the
 * higher the "ink level" climbs and the more twists join in:
 *   1. Classic — name the ink (Hard flips to "what does the WORD say?" sometimes)
 *   2. Sneaky dots — the color dots on the answer buttons lie; read the words!
 *   3. Flip! — WORD questions join on every difficulty
 *   4. Paint splash — the word sits on a paint splash; some rounds ask for the PAINT
 *   5. Double trouble — two words; the question says which one (top or bottom)
 *   6. Ink storm — everything mixed, plus an extra answer to choose from
 */
export type StroopAsk = 'ink' | 'word' | 'paint';

export interface StroopWord {
  wordKey: string;
  inkKey: string;
}

export interface StroopPrompt extends StroopWord {
  /** The word the question is about is `wordKey`/`inkKey`. */
  ask: StroopAsk;
  level: number;
  /** Paint splash behind the word (level 4+). */
  paintKey?: string;
  /** A second word (level 5+). The target word is then `target`, the other is `other`. */
  other?: StroopWord;
  target?: 'top' | 'bottom';
  /** Level 2+: a misleading dot color for each option id (visual only). */
  sneakyDots?: Record<string, string>;
}

export const MAX_INK_LEVEL = 6;
export const INK_LEVEL_NAMES = ['Classic', 'Sneaky dots', 'Flip!', 'Paint splash', 'Double trouble', 'Ink storm'];

const OPTION_COUNT: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 4 };
const MATCHING_CHANCE: Record<Difficulty, number> = { easy: 0.3, medium: 0.2, hard: 0.15 };
const FLIP_CHANCE: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0.3 };

/** Correct answers needed to reach each ink level (index 0 = level 1). */
const INK_THRESHOLDS: Record<Difficulty, number[]> = {
  easy: [0, 6, 12, 20, 30, 42],
  medium: [0, 5, 10, 16, 24, 34],
  hard: [0, 4, 8, 13, 20, 28],
};

export function inkLevel(difficulty: Difficulty, correctSoFar = 0): number {
  const t = INK_THRESHOLDS[difficulty];
  let level = 1;
  for (let i = 1; i < t.length; i++) if (correctSoFar >= t[i]) level = i + 1;
  return level;
}

/** Pairs that look too alike for a word to stay readable on top of the other. */
const TOO_CLOSE = new Set(['red|pink', 'red|orange', 'yellow|orange', 'blue|purple', 'pink|purple']);
function tooClose(a: string, b: string): boolean {
  return a === b || TOO_CLOSE.has(`${a}|${b}`) || TOO_CLOSE.has(`${b}|${a}`);
}

function makeWord(rng: Rng, pool: GameColor[], matchingChance: number): StroopWord {
  const word = pick(rng, pool);
  const matching = rng() < matchingChance;
  const ink = matching
    ? word
    : pick(
        rng,
        pool.filter((c) => c.key !== word.key),
      );
  return { wordKey: word.key, inkKey: ink.key };
}

export function generateStroopRound(difficulty: Difficulty, rng: Rng, correctSoFar = 0): ChoiceRound<StroopPrompt> {
  const stage = stageFor(correctSoFar);
  const level = inkLevel(difficulty, correctSoFar);
  const pool = colorsFor(difficulty);
  const optionCount = Math.min(
    OPTION_COUNT[difficulty] + (difficulty === 'easy' && stage >= 2 ? 1 : 0) + (level >= 6 ? 1 : 0),
    pool.length,
  );
  const matchingChance = MATCHING_CHANCE[difficulty] / stage;

  // From level 3 the WORD twist joins on every difficulty.
  let flipChance = FLIP_CHANCE[difficulty] + (stage >= 3 && difficulty !== 'easy' ? 0.05 * (stage - 2) + 0.1 : 0);
  if (level >= 3) flipChance = Math.max(flipChance, difficulty === 'easy' ? 0.2 : 0.3);

  // Which kind of round: plain, paint splash (4+) or two words (5+).
  const roll = rng();
  const double = level >= 5 && roll < 0.4;
  const paint = !double && level >= 4 && roll < (level >= 5 ? 0.75 : 0.4);

  const target = makeWord(rng, pool, matchingChance);
  let other: StroopWord | undefined;
  let where: 'top' | 'bottom' | undefined;
  if (double) {
    // The second word uses a different word, so "top" and "bottom" really matter.
    do other = makeWord(rng, pool, 0);
    while (other.wordKey === target.wordKey && pool.length > 1);
    where = rng() < 0.5 ? 'top' : 'bottom';
  }

  let paintKey: string | undefined;
  if (paint) {
    const choices = pool.filter((c) => !tooClose(c.key, target.inkKey) && c.key !== target.wordKey);
    paintKey = choices.length > 0 ? pick(rng, choices).key : undefined;
  }

  let ask: StroopAsk = rng() < flipChance ? 'word' : 'ink';
  if (paintKey && rng() < 0.5) ask = 'paint';

  const correctKey = ask === 'paint' ? paintKey! : ask === 'ink' ? target.inkKey : target.wordKey;

  // The "trap" answers (the other things on screen) are offered whenever there's room.
  const traps = [target.wordKey, target.inkKey, paintKey, other?.inkKey, other?.wordKey].filter(
    (k): k is string => !!k && k !== correctKey,
  );
  const required = [correctKey, ...new Set(traps)].slice(0, optionCount);
  const fillers = sample(
    rng,
    pool.filter((c) => !required.includes(c.key)),
    optionCount - required.length,
  ).map((c) => c.key);
  const options = shuffle(rng, [...required, ...fillers]).map((key) => ({
    id: key,
    label: getColor(key).name,
    colorKey: key,
  }));

  // Level 2+: each answer's dot shows a different color than its label says.
  let sneakyDots: Record<string, string> | undefined;
  if (level >= 2) {
    sneakyDots = {};
    for (const o of options)
      sneakyDots[o.id] = pick(
        rng,
        pool.filter((c) => c.key !== o.id),
      ).key;
  }

  return {
    kind: 'choice',
    prompt: { ...target, ask, level, paintKey, other, target: where, sneakyDots },
    options,
    correctId: correctKey,
  };
}
