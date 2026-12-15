import { numericOptions, pick, randInt } from '../rng';
import { rampTier } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

/**
 * Pattern Path — spot the rule in a number sequence and fill in the gap.
 * After every answer the rule is shown in plain words so players learn from it.
 */
export type PatternKind = 'add' | 'subtract' | 'multiply' | 'alternate' | 'growing' | 'squares' | 'fibonacci';

export interface PatternPrompt {
  kind: PatternKind;
  items: (number | null)[];
  missingIndex: number;
  rule: string;
}

const KINDS_BY_TIER: readonly PatternKind[][] = [
  ['add', 'subtract'],
  ['add', 'subtract', 'multiply', 'growing'],
  ['add', 'subtract', 'multiply', 'growing', 'alternate'],
  ['add', 'multiply', 'growing', 'alternate', 'squares', 'fibonacci'],
];

const START_TIER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

export function buildSequence(kind: PatternKind, length: number, rng: Rng): { values: number[]; rule: string } {
  const values: number[] = [];
  switch (kind) {
    case 'add': {
      const start = randInt(rng, 1, 20);
      const step = randInt(rng, 2, 9);
      for (let i = 0; i < length; i++) values.push(start + step * i);
      return { values, rule: `Add ${step} each time` };
    }
    case 'subtract': {
      const step = randInt(rng, 2, 9);
      const start = step * length + randInt(rng, 1, 20);
      for (let i = 0; i < length; i++) values.push(start - step * i);
      return { values, rule: `Take away ${step} each time` };
    }
    case 'multiply': {
      const factor = pick(rng, [2, 2, 3]);
      const start = randInt(rng, 1, factor === 2 ? 5 : 3);
      for (let i = 0; i < length; i++) values.push(start * factor ** i);
      return { values, rule: `Multiply by ${factor} each time` };
    }
    case 'alternate': {
      const up = randInt(rng, 3, 9);
      const down = randInt(rng, 1, up - 1);
      let v = randInt(rng, 5, 20);
      for (let i = 0; i < length; i++) {
        values.push(v);
        v = i % 2 === 0 ? v + up : v - down;
      }
      return { values, rule: `Add ${up}, then take away ${down}, again and again` };
    }
    case 'growing': {
      let v = randInt(rng, 1, 10);
      const firstStep = randInt(rng, 1, 3);
      for (let i = 0; i < length; i++) {
        values.push(v);
        v += firstStep + i;
      }
      return { values, rule: `The jump grows by 1 each time (+${firstStep}, +${firstStep + 1}, …)` };
    }
    case 'squares': {
      const start = randInt(rng, 1, 5);
      for (let i = 0; i < length; i++) values.push((start + i) ** 2);
      return { values, rule: 'Square numbers: n × n' };
    }
    case 'fibonacci': {
      let a = randInt(rng, 1, 4);
      let b = randInt(rng, a, a + 4);
      for (let i = 0; i < length; i++) {
        values.push(a);
        [a, b] = [b, a + b];
      }
      return { values, rule: 'Each number is the sum of the two before it' };
    }
  }
}

export function generatePatternRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<PatternPrompt> {
  const tier = Math.min(rampTier(START_TIER[difficulty], correctSoFar, 5, 1), KINDS_BY_TIER.length - 1);
  const kind = pick(rng, KINDS_BY_TIER[tier]);
  const length = difficulty === 'hard' ? 6 : 5;
  const { values, rule } = buildSequence(kind, length, rng);
  // Easy hides the last number; harder levels may hide any of the later numbers.
  // (Fibonacci needs two visible seeds before the gap.)
  const minIndex = kind === 'fibonacci' ? 2 : 1;
  const missingIndex = difficulty === 'easy' ? length - 1 : randInt(rng, minIndex, length - 1);
  const answer = values[missingIndex];
  const items = values.map((v, i) => (i === missingIndex ? null : v));
  const options = numericOptions(rng, answer, 4, Math.max(3, Math.round(Math.abs(answer) * 0.25)));
  return {
    kind: 'choice',
    prompt: { kind, items, missingIndex, rule },
    options: options.map((v) => ({ id: String(v), label: String(v) })),
    correctId: String(answer),
  };
}
