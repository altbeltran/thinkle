import { colorsFor, getColor } from '../colors';
import { numericOptions, pick, randInt, sample, shuffle } from '../rng';
import { rampTier } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

/**
 * Pattern Path — a path of stepping stones follows a rule.
 *  - "gap":   a numbered stone is missing; find the number.
 *  - "shape": the stones show shapes; find the missing one.
 *  - "odd":   every stone is there, but one is wrong; tap it.
 * After every answer the rule is shown in plain words so players learn from it.
 */
export type PatternVariant = 'gap' | 'shape' | 'odd';
export type PatternKind = 'add' | 'subtract' | 'multiply' | 'alternate' | 'growing' | 'squares' | 'fibonacci';

export interface PatternPrompt {
  variant: PatternVariant;
  /** Numbers, or color keys for shape stones (each color always has its own shape). Null is the gap. */
  items: (number | string | null)[];
  /** gap, shape: where the missing stone goes. */
  missingIndex?: number;
  /** The rule in words. Online it only arrives with the answer. */
  rule: string;
  /** odd: the number that belongs on the wrong stone. */
  fix?: number;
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

/** Repeating shapes, as positions in a small set: "aab" is two of one, then one of another. */
const SHAPE_PATTERNS: readonly string[][] = [
  ['ab', 'aab', 'abb'],
  ['aab', 'abb', 'abc', 'aabb'],
  ['abc', 'aabb', 'abac', 'abcb'],
];

/** Kinds that stay clear when one number is wrong: no other rule fits the rest. */
const ODD_KINDS: readonly PatternKind[][] = [
  ['add', 'subtract'],
  ['add', 'subtract'],
  ['add', 'subtract', 'multiply'],
  ['add', 'subtract', 'multiply', 'squares'],
];

/** Right answers in a round before each kind of path joins in. */
const PATTERN_UNLOCKS: Record<PatternVariant, number> = { gap: 0, shape: 1, odd: 4 };
/** Number paths come up more often than each of the others. */
const GAP_SHARE = 0.4;

export function generatePatternRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<PatternPrompt> {
  const tier = Math.min(rampTier(START_TIER[difficulty], correctSoFar, 5, 1), KINDS_BY_TIER.length - 1);
  const tricks = (['shape', 'odd'] as const).filter((v) => correctSoFar >= PATTERN_UNLOCKS[v]);
  const variant: PatternVariant = tricks.length === 0 || rng() < GAP_SHARE ? 'gap' : pick(rng, tricks);
  const length = difficulty === 'hard' ? 6 : 5;
  if (variant === 'shape') return shapeRound(difficulty, tier, rng);
  if (variant === 'odd') return oddRound(tier, length, rng);

  const kind = pick(rng, KINDS_BY_TIER[tier]);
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
    prompt: { variant, items, missingIndex, rule },
    options: options.map((v) => ({ id: String(v), label: String(v) })),
    correctId: String(answer),
  };
}

const shapeName = (key: string) => getColor(key).symbol;
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

function shapeRound(difficulty: Difficulty, tier: number, rng: Rng): ChoiceRound<PatternPrompt> {
  const pattern = pick(rng, SHAPE_PATTERNS[Math.min(tier, SHAPE_PATTERNS.length - 1)]);
  const colors = sample(rng, colorsFor(difficulty === 'easy' ? 'medium' : 'hard'), 4).map((c) => c.key);
  const unit = [...pattern].map((letter) => colors['abc'.indexOf(letter)]);
  const length = 7;
  const values = Array.from({ length }, (_, i) => unit[i % unit.length]);
  // One whole turn of the pattern is always in sight before the gap.
  const missingIndex = difficulty === 'easy' ? length - 1 : randInt(rng, unit.length, length - 1);
  const used = colors.slice(0, new Set(pattern).size);
  const options = shuffle(rng, colors.slice(0, Math.max(3, used.length + 1)));
  return {
    kind: 'choice',
    prompt: {
      variant: 'shape',
      items: values.map((v, i) => (i === missingIndex ? null : v)),
      missingIndex,
      rule: `${capital(unit.map(shapeName).join(', '))}, again and again`,
    },
    options: options.map((key) => ({ id: key, label: capital(shapeName(key)), colorKey: key })),
    correctId: values[missingIndex],
  };
}

/** The answer id for tapping a stone on the path itself. */
export function stoneId(index: number): string {
  return `stone-${index}`;
}

function oddRound(tier: number, length: number, rng: Rng): ChoiceRound<PatternPrompt> {
  const { values, rule } = buildSequence(pick(rng, ODD_KINDS[tier]), length, rng);
  const wrongIndex = randInt(rng, 1, length - 1);
  const right = values[wrongIndex];
  let wrong = right;
  while (wrong === right || wrong < 1 || values.includes(wrong)) wrong = right + randInt(rng, -3, 3);
  const items = values.map((v, i) => (i === wrongIndex ? wrong : v));
  return {
    kind: 'choice',
    prompt: { variant: 'odd', items, rule, fix: right },
    options: items.map((v, i) => ({ id: stoneId(i), label: String(v) })),
    correctId: stoneId(wrongIndex),
  };
}
