import { numericOptions, pick, randInt } from '../rng';
import { rampTier } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

export type Operator = '+' | '−' | '×' | '÷';

export interface Equation {
  a: number;
  b: number;
  op: Operator;
  answer: number;
  text: string;
}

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

export function generateEquation(tier: number, rng: Rng): Equation {
  const spec = MATH_TIERS[Math.max(0, Math.min(tier, MATH_TIERS.length - 1))];
  const op = pick(rng, spec.ops);
  let a: number;
  let b: number;
  switch (op) {
    case '+': {
      a = randInt(rng, 1, Math.max(1, spec.addMax - 1));
      b = randInt(rng, 1, Math.max(1, spec.addMax - a));
      break;
    }
    case '−': {
      a = randInt(rng, 2, spec.addMax);
      b = randInt(rng, 1, a); // never negative results
      break;
    }
    case '×': {
      a = randInt(rng, 2, spec.mulMax);
      b = randInt(rng, 2, spec.mulMax);
      break;
    }
    case '÷': {
      b = randInt(rng, 2, spec.divMax);
      const quotient = randInt(rng, 1, spec.divMax);
      a = b * quotient; // always a whole-number answer
      break;
    }
  }
  const answer = solve(a, op, b);
  return { a, b, op, answer, text: `${a} ${op} ${b}` };
}

export function distractorSpread(answer: number): number {
  return Math.max(3, Math.round(Math.abs(answer) * 0.2));
}

export interface MathRushPrompt {
  equation: Equation;
  tier: number;
}

export function generateMathRushRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<MathRushPrompt> {
  const tier = mathTier(difficulty, correctSoFar);
  const equation = generateEquation(tier, rng);
  const values = numericOptions(rng, equation.answer, 4, distractorSpread(equation.answer));
  return {
    kind: 'choice',
    prompt: { equation, tier },
    options: values.map((v) => ({ id: String(v), label: String(v) })),
    correctId: String(equation.answer),
  };
}
