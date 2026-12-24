import { colorsFor, getColor } from '../colors';
import { numericOptions, pick, randInt, sample, shuffle } from '../rng';
import { rampTier } from '../scoring';
import type { ChoiceOption, ChoiceRound, Difficulty, Rng } from '../types';
import { distractorSpread, generateLongEquation, type Equation } from './math';

/**
 * Rainbow Math — colors stand for sums and numbers.
 *  - "card": several sums on colored cards; solve only the color Mo asks for. The answers
 *            to the other cards are offered as tempting distractors.
 *  - "code": every paint is worth a number; add up a row of paints.
 *  - "jar":  pour the right drops to fill the jar to exactly the number Mo wants.
 */
export type RainbowVariant = 'card' | 'code' | 'jar';

export interface ColoredEquation extends Equation {
  colorKey: string;
}

export interface Paint {
  colorKey: string;
  value: number;
}

export interface ColorMathPrompt {
  variant: RainbowVariant;
  /** card */
  equations?: ColoredEquation[];
  targetColorKey?: string;
  /** code, jar: what each paint is worth. */
  paints?: Paint[];
  /** code: the paints to add up, in order. */
  row?: string[];
  /** jar: the number to reach, and how many drops it takes. */
  goal?: number;
  drops?: number;
}

const EQUATION_COUNT: Record<Difficulty, number> = { easy: 2, medium: 3, hard: 3 };
const START_TIER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 3 };

/** Every this many correct answers in a round, sums gain one more number and jars one more drop. */
export const RAINBOW_LONGER_EVERY: Record<Difficulty, number> = { easy: 10, medium: 8, hard: 6 };
export const RAINBOW_MAX_TERMS: Record<Difficulty, number> = { easy: 3, medium: 3, hard: 4 };

export function rainbowTerms(difficulty: Difficulty, correctSoFar: number): number {
  return Math.min(2 + Math.floor(correctSoFar / RAINBOW_LONGER_EVERY[difficulty]), RAINBOW_MAX_TERMS[difficulty]);
}

/** Right answers in a round before each kind of question joins in. */
const RAINBOW_UNLOCKS: Record<RainbowVariant, number> = { card: 0, code: 2, jar: 4 };
/** The most a paint can be worth, by tier. */
const PAINT_MAX = [6, 9, 12, 15, 20, 25];

export function generateColorMathRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<ColorMathPrompt> {
  const tier = Math.min(rampTier(START_TIER[difficulty], correctSoFar, 8, 1), 5);
  const terms = rainbowTerms(difficulty, correctSoFar);
  const variant = pick(
    rng,
    (Object.keys(RAINBOW_UNLOCKS) as RainbowVariant[]).filter((v) => correctSoFar >= RAINBOW_UNLOCKS[v]),
  );
  if (variant === 'code') return codeRound(difficulty, tier, terms, rng);
  if (variant === 'jar') return jarRound(difficulty, tier, Math.min(terms, 3), rng);
  return cardRound(difficulty, tier, terms, rng);
}

function numberOptions(answer: number, traps: number[], rng: Rng): ChoiceOption[] {
  const values = new Set<number>([answer, ...traps]);
  for (const v of numericOptions(rng, answer, 6, distractorSpread(answer))) {
    if (values.size >= 4) break;
    values.add(v);
  }
  return shuffle(rng, [...values]).map((v) => ({ id: String(v), label: String(v) }));
}

function cardRound(difficulty: Difficulty, tier: number, terms: number, rng: Rng): ChoiceRound<ColorMathPrompt> {
  const palette = sample(rng, colorsFor(difficulty), EQUATION_COUNT[difficulty]);
  const equations: ColoredEquation[] = [];
  const usedAnswers = new Set<number>();
  for (const color of palette) {
    let eq = generateLongEquation(tier, terms, rng);
    let guard = 0;
    while (usedAnswers.has(eq.answer) && guard < 30) {
      eq = generateLongEquation(tier, terms, rng);
      guard++;
    }
    usedAnswers.add(eq.answer);
    equations.push({ ...eq, colorKey: color.key });
  }
  const target = pick(rng, equations);
  return {
    kind: 'choice',
    prompt: { variant: 'card', equations, targetColorKey: target.colorKey },
    options: numberOptions(
      target.answer,
      equations.filter((e) => e !== target).map((e) => e.answer),
      rng,
    ),
    correctId: String(target.answer),
  };
}

/** A few paints, each worth a different number. */
function mixPaints(difficulty: Difficulty, count: number, max: number, rng: Rng): Paint[] {
  const values: number[] = [];
  while (values.length < count) {
    const n = randInt(rng, 1, max);
    if (!values.includes(n)) values.push(n);
  }
  return sample(rng, colorsFor(difficulty), count).map((c, i) => ({ colorKey: c.key, value: values[i] }));
}

function codeRound(difficulty: Difficulty, tier: number, terms: number, rng: Rng): ChoiceRound<ColorMathPrompt> {
  const paints = mixPaints(difficulty, difficulty === 'easy' ? 2 : 3, PAINT_MAX[tier], rng);
  // At least two different paints, so there is always something to look up.
  const [first, second] = sample(rng, paints, 2);
  const row = shuffle(rng, [
    first.colorKey,
    second.colorKey,
    ...Array.from({ length: terms - 2 }, () => pick(rng, paints).colorKey),
  ]);
  const worth = (key: string) => paints.find((p) => p.colorKey === key)!.value;
  const answer = row.reduce((sum, key) => sum + worth(key), 0);
  return {
    kind: 'choice',
    prompt: { variant: 'code', paints, row },
    options: numberOptions(answer, [], rng),
    correctId: String(answer),
  };
}

/** The id of a set of drops: the order they were poured in doesn't matter. */
export function dropsId(keys: readonly string[]): string {
  return [...keys].sort().join('+');
}

/** Every way to pour `drops` drops from these paints. */
function pours(paints: readonly Paint[], drops: number): Paint[][] {
  if (drops === 0) return [[]];
  return paints.flatMap((p, i) => pours(paints.slice(i), drops - 1).map((rest) => [p, ...rest]));
}

const total = (paints: readonly Paint[]) => paints.reduce((sum, p) => sum + p.value, 0);

function jarRound(difficulty: Difficulty, tier: number, drops: number, rng: Rng): ChoiceRound<ColorMathPrompt> {
  for (;;) {
    const paints = mixPaints(difficulty, difficulty === 'hard' ? 4 : 3, PAINT_MAX[tier], rng);
    const all = pours(paints, drops);
    // Only goals that a single set of drops can reach.
    const fair = all.filter((pour) => all.filter((other) => total(other) === total(pour)).length === 1);
    if (fair.length === 0) continue;
    const right = pick(rng, fair);
    return {
      kind: 'choice',
      prompt: { variant: 'jar', paints, goal: total(right), drops },
      options: all.map((pour) => ({
        id: dropsId(pour.map((p) => p.colorKey)),
        label: pour.map((p) => `${getColor(p.colorKey).name} ${p.value}`).join(' and '),
      })),
      correctId: dropsId(right.map((p) => p.colorKey)),
    };
  }
}

/** Codes and jars take a little more thought than one sum. */
export function rainbowBonus({ variant, drops, row }: ColorMathPrompt): number {
  return variant === 'jar' ? 2 + drops! * 2 : variant === 'code' ? row!.length : 0;
}
