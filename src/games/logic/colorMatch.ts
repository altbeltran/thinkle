import { colorsFor, getColor, type GameColor } from '../colors';
import { pick, randInt, sample, shuffle } from '../rng';
import { stageFor } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

/**
 * Hue Hunt — every answer is a bubble to pop.
 *  - "swatch": a color swims by, pop the bubble with its name.
 *  - "name":   pop the bubble of the color Mo calls.
 *  - "all":    pop every bubble of that color.
 *  - "avoid":  pop the one bubble that is none of the colors Mo names.
 *  - "mix":    two paints meet, pop the color they make.
 */
export type HueVariant = 'swatch' | 'name' | 'all' | 'avoid' | 'mix';

export interface Bubble {
  id: string;
  colorKey: string;
}

export interface ColorMatchPrompt {
  variant: HueVariant;
  /** swatch, name, all: the color the question is about. */
  colorKey?: string;
  /** avoid: the colors to leave alone. mix: the two paints. */
  others?: string[];
  /** all: every bubble in the water, right or wrong. */
  bubbles?: Bubble[];
}

/** "all" rounds are answered as a whole: every right bubble popped, or a different one first. */
export const POPPED_ALL = 'all';
export const POPPED_WRONG = 'slip';

/** Two paints and the color they make. */
export const MIXES: readonly [string, string, string][] = [
  ['red', 'yellow', 'orange'],
  ['blue', 'yellow', 'green'],
  ['red', 'blue', 'purple'],
];

const OPTION_COUNT: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 6 };

/** The in-round level (1 to 5) at which each kind of question joins in. */
export const HUE_UNLOCKS: Record<Difficulty, Record<HueVariant, number>> = {
  easy: { name: 1, swatch: 1, all: 2, avoid: 3, mix: 4 },
  medium: { name: 1, swatch: 1, all: 1, avoid: 2, mix: 3 },
  hard: { name: 1, swatch: 1, all: 1, avoid: 1, mix: 2 },
};

const option = (c: GameColor) => ({ id: c.key, label: c.name, colorKey: c.key });

/**
 * Gets harder inside a round: more bubbles appear (up to the whole palette), and new kinds
 * of questions join in.
 */
export function generateColorMatchRound(
  difficulty: Difficulty,
  rng: Rng,
  previousKey?: string,
  correctSoFar = 0,
): ChoiceRound<ColorMatchPrompt> {
  const stage = stageFor(correctSoFar);
  const pool =
    stage >= 3 && difficulty !== 'hard' ? colorsFor(difficulty === 'easy' ? 'medium' : 'hard') : colorsFor(difficulty);
  const optionCount = Math.min(OPTION_COUNT[difficulty] + Math.floor((stage - 1) / 2), pool.length);
  const fresh = pool.filter((c) => c.key !== previousKey);
  const mixes = MIXES.filter(([, , made]) => fresh.some((c) => c.key === made));
  const unlocked = HUE_UNLOCKS[difficulty];
  const variant = pick(
    rng,
    (Object.keys(unlocked) as HueVariant[]).filter((v) => stage >= unlocked[v] && (v !== 'mix' || mixes.length > 0)),
  );

  const others = (key: string, count: number) =>
    sample(
      rng,
      pool.filter((c) => c.key !== key),
      count,
    );

  if (variant === 'mix') {
    const [a, b, made] = pick(rng, mixes);
    // The paints themselves are in the water too: easy to grab by mistake.
    const traps = [a, b, ...others(made, pool.length).map((c) => c.key)].filter((k, i, all) => all.indexOf(k) === i);
    const keys = [made, ...traps.slice(0, Math.max(2, optionCount - 1))];
    return {
      kind: 'choice',
      prompt: { variant, others: rng() < 0.5 ? [a, b] : [b, a] },
      options: shuffle(rng, keys).map((k) => option(getColor(k))),
      correctId: made,
    };
  }

  const target = pick(rng, fresh);

  if (variant === 'all') {
    const wanted = randInt(rng, 2, stage >= 3 || difficulty === 'hard' ? 4 : 3);
    const total = Math.min(9, 4 + Math.min(stage, 4) + (difficulty === 'easy' ? 0 : 1));
    const decoys = others(target.key, 3);
    const keys = [
      ...Array.from({ length: wanted }, () => target.key),
      ...Array.from({ length: Math.max(2, total - wanted) }, (_, i) => decoys[i % decoys.length].key),
    ];
    return {
      kind: 'choice',
      prompt: {
        variant,
        colorKey: target.key,
        bubbles: shuffle(rng, keys).map((colorKey, i) => ({ id: `b${i}`, colorKey })),
      },
      options: [
        { id: POPPED_ALL, label: `Every ${target.name.toLowerCase()} bubble` },
        { id: POPPED_WRONG, label: 'A different color' },
      ],
      correctId: POPPED_ALL,
    };
  }

  // "Not red, not blue…" stays short enough to read: at most three colors to avoid.
  const distractors = others(target.key, variant === 'avoid' ? Math.min(3, optionCount - 1) : optionCount - 1);
  return {
    kind: 'choice',
    prompt:
      variant === 'avoid' ? { variant, others: distractors.map((c) => c.key) } : { variant, colorKey: target.key },
    options: shuffle(rng, [target, ...distractors]).map(option),
    correctId: target.key,
  };
}

/** How many bubbles a right answer takes. */
export function hueTaps({ variant, colorKey, bubbles }: ColorMatchPrompt): number {
  return variant === 'all' ? bubbles!.filter((b) => b.colorKey === colorKey).length : 1;
}

/** Trickier questions are worth a little more. */
export function hueBonus(prompt: ColorMatchPrompt): number {
  if (prompt.variant === 'all') return hueTaps(prompt) * 2;
  return prompt.variant === 'mix' ? 5 : prompt.variant === 'avoid' ? 3 : 0;
}
