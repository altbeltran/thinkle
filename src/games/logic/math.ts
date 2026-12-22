import { numericOptions, pick, randInt } from '../rng';
import { rampTier } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

export type Operator = '+' | '−' | '×' | '÷';

export interface Equation {
  /** First step of the problem (the whole problem when `terms` is 2). */
  a: number;
  b: number;
  op: Operator;
  answer: number;
  text: string;
  /** Screen-reader / voice friendly version, e.g. "7 plus 5 minus 3". */
  spoken: string;
  /** How many numbers the problem has (2 = a classic `a op b`). */
  terms: number;
}

export const SPOKEN_OP: Record<Operator, string> = {
  '+': 'plus',
  '−': 'minus',
  '×': 'times',
  '÷': 'divided by',
};

interface TierSpec {
  ops: Operator[];
  addMax: number;
  mulMax: number;
  divMax: number;
}

/** Tiers 0–5, from tiny sums to two-digit arithmetic and times tables. */
export const MATH_TIERS: readonly TierSpec[] = [
  { ops: ['+', '−'], addMax: 10, mulMax: 0, divMax: 0 },
  { ops: ['+', '−'], addMax: 20, mulMax: 0, divMax: 0 },
  { ops: ['+', '−', '×'], addMax: 50, mulMax: 5, divMax: 0 },
  { ops: ['+', '−', '×', '÷'], addMax: 100, mulMax: 10, divMax: 5 },
  { ops: ['+', '−', '×', '÷'], addMax: 200, mulMax: 12, divMax: 10 },
  { ops: ['+', '−', '×', '÷'], addMax: 500, mulMax: 15, divMax: 12 },
];

export const MATH_START_TIER: Record<Difficulty, number> = { easy: 0, medium: 2, hard: 3 };

export function mathTier(difficulty: Difficulty, correctSoFar: number): number {
  return Math.min(rampTier(MATH_START_TIER[difficulty], correctSoFar), MATH_TIERS.length - 1);
}

export function solve(a: number, op: Operator, b: number): number {
  switch (op) {
    case '+':
      return a + b;
    case '−':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return a / b;
  }
}

function makePair(spec: TierSpec, op: Operator, rng: Rng): { a: number; b: number } {
  switch (op) {
    case '+': {
      const a = randInt(rng, 1, Math.max(1, spec.addMax - 1));
      return { a, b: randInt(rng, 1, Math.max(1, spec.addMax - a)) };
    }
    case '−': {
      const a = randInt(rng, 2, spec.addMax);
      return { a, b: randInt(rng, 1, a) }; // never negative results
    }
    case '×':
      return { a: randInt(rng, 2, spec.mulMax), b: randInt(rng, 2, spec.mulMax) };
    case '÷': {
      const b = randInt(rng, 2, spec.divMax);
      return { a: b * randInt(rng, 1, spec.divMax), b }; // always a whole-number answer
    }
  }
}

function tierSpec(tier: number): TierSpec {
  return MATH_TIERS[Math.max(0, Math.min(tier, MATH_TIERS.length - 1))];
}

export function generateEquation(tier: number, rng: Rng): Equation {
  const spec = tierSpec(tier);
  const op = pick(rng, spec.ops);
  const { a, b } = makePair(spec, op, rng);
  return {
    a,
    b,
    op,
    answer: solve(a, op, b),
    text: `${a} ${op} ${b}`,
    spoken: `${a} ${SPOKEN_OP[op]} ${b}`,
    terms: 2,
  };
}

/**
 * A longer problem with `terms` numbers, e.g. `7 + 5 − 3` or `6 × 4 + 9 − 2`.
 * After an optional × or ÷ opener it is a chain of + and −, so reading it left
 * to right gives the same answer as the usual order of operations. Running
 * totals stay above zero, and each added number stays small enough to
 * work out in your head.
 */
export function generateLongEquation(tier: number, terms: number, rng: Rng): Equation {
  if (terms <= 2) return generateEquation(tier, rng);
  const spec = tierSpec(tier);
  const stepMax = Math.min(60, Math.max(9, Math.round(spec.addMax / terms)));

  const timesOps = spec.ops.filter((o) => o === '×' || o === '÷');
  let a: number;
  let b: number;
  let op: Operator;
  let total: number;
  let numbersLeft: number;
  const text: string[] = [];
  const spoken: string[] = [];

  if (timesOps.length > 0 && rng() < 0.4) {
    op = pick(rng, timesOps);
    ({ a, b } = makePair(spec, op, rng));
    total = solve(a, op, b);
    text.push(`${a} ${op} ${b}`);
    spoken.push(`${a} ${SPOKEN_OP[op]} ${b}`);
    numbersLeft = terms - 2;
  } else {
    total = randInt(rng, 2, stepMax);
    text.push(String(total));
    spoken.push(String(total));
    a = total;
    b = 0;
    op = '+';
    numbersLeft = terms - 1;
  }

  for (let i = 0; i < numbersLeft; i++) {
    const step: Operator = total >= 2 && rng() < 0.45 ? '−' : '+';
    const n = step === '−' ? randInt(rng, 1, Math.min(stepMax, total - 1)) : randInt(rng, 1, stepMax);
    if (text.length === 1 && b === 0) {
      op = step;
      b = n;
    }
    total = solve(total, step, n);
    text.push(`${step} ${n}`);
    spoken.push(`${SPOKEN_OP[step]} ${n}`);
  }

  return { a, b, op, answer: total, text: text.join(' '), spoken: spoken.join(' '), terms };
}

/**
 * Text for the screen: each sign is glued to the number after it with a
 * no-break space, so a long problem that wraps never leaves a sign dangling
 * at the end of a line.
 */
export function displayText(text: string): string {
  return text.replace(/ ([+−×÷=]) /g, ' $1\u00A0');
}

/** Sum Sprint: every this many correct answers in a round, problems gain one more number. */
export const SPRINT_LONGER_EVERY: Record<Difficulty, number> = { easy: 8, medium: 6, hard: 5 };
export const SPRINT_MAX_TERMS: Record<Difficulty, number> = { easy: 4, medium: 5, hard: 5 };

export function sprintTerms(difficulty: Difficulty, correctSoFar: number): number {
  return Math.min(2 + Math.floor(correctSoFar / SPRINT_LONGER_EVERY[difficulty]), SPRINT_MAX_TERMS[difficulty]);
}

export function distractorSpread(answer: number): number {
  return Math.max(3, Math.round(Math.abs(answer) * 0.2));
}

export interface MathRushPrompt {
  equation: Equation;
  tier: number;
  terms: number;
}

export function generateMathRushRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<MathRushPrompt> {
  const tier = mathTier(difficulty, correctSoFar);
  const terms = sprintTerms(difficulty, correctSoFar);
  const equation = generateLongEquation(tier, terms, rng);
  const values = numericOptions(rng, equation.answer, 4, distractorSpread(equation.answer));
  return {
    kind: 'choice',
    prompt: { equation, tier, terms },
    options: values.map((v) => ({ id: String(v), label: String(v) })),
    correctId: String(equation.answer),
  };
}
