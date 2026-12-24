import { numericOptions, pick, randInt, shuffle } from '../rng';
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

/**
 * Sum Sprint asks in four ways:
 *  - "solve":   7 + 5 = □
 *  - "missing": 7 + □ = 12
 *  - "sign":    7 □ 5 = 12, choose the sign
 *  - "make":    make 12 with two of the numbers
 */
export type SprintVariant = 'solve' | 'missing' | 'sign' | 'make';

/** Marks the empty spot in a line. */
export const GAP = '□';

export interface MathRushPrompt {
  variant: SprintVariant;
  /** The line on the board, with a GAP where the answer goes. */
  line: string;
  /** Screen-reader friendly version of the line. */
  spoken: string;
  tier: number;
  terms: number;
  /** The whole sum, answer included. Never sent to a phone in an online match. */
  equation?: Equation;
  /** make: the numbers to choose from, and what two of them add up to. */
  tiles?: number[];
  target?: number;
}

const SIGNS: readonly Operator[] = ['+', '−', '×', '÷'];

/** Right answers in a round before each kind of question joins in, and the lowest tier it suits. */
const SPRINT_UNLOCKS: Record<SprintVariant, { after: number; tier: number }> = {
  solve: { after: 0, tier: 0 },
  missing: { after: 2, tier: 0 },
  make: { after: 4, tier: 0 },
  sign: { after: 6, tier: 2 },
};
/** Ordinary sums come up more often than each of the others. */
const SOLVE_SHARE = 0.4;

/** Longer, harder and trickier problems are worth a little more. */
export function mathRushBonus({ tier, terms, variant }: Pick<MathRushPrompt, 'tier' | 'terms' | 'variant'>): number {
  return tier * 2 + (terms - 2) * 3 + { solve: 0, missing: 3, sign: 2, make: 5 }[variant];
}

/** Every way to choose two of `count` tiles, as answer ids: "0-1", "0-2"… */
export function pairId(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

const MAKE_MAX = [9, 12, 20, 35, 60, 90];

/** Tiles where exactly one pair adds up to the target. */
function makeTiles(tier: number, rng: Rng): { tiles: number[]; target: number; pair: [number, number] } {
  const max = MAKE_MAX[tier];
  const count = tier < 2 ? 4 : 5;
  for (;;) {
    const tiles: number[] = [];
    while (tiles.length < count) {
      const n = randInt(rng, 1, max);
      if (!tiles.includes(n)) tiles.push(n);
    }
    const target = tiles[0] + tiles[1];
    const sums: number[] = [];
    tiles.forEach((a, i) => tiles.slice(i + 1).forEach((b) => sums.push(a + b)));
    if (sums.filter((s) => s === target).length > 1) continue;
    const mixed = shuffle(rng, tiles);
    return { tiles: mixed, target, pair: [mixed.indexOf(tiles[0]), mixed.indexOf(tiles[1])] };
  }
}

export function generateMathRushRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<MathRushPrompt> {
  const tier = mathTier(difficulty, correctSoFar);
  const terms = sprintTerms(difficulty, correctSoFar);
  const tricks = (['missing', 'make', 'sign'] as const).filter(
    (v) => correctSoFar >= SPRINT_UNLOCKS[v].after && tier >= SPRINT_UNLOCKS[v].tier,
  );
  const variant: SprintVariant = tricks.length === 0 || rng() < SOLVE_SHARE ? 'solve' : pick(rng, tricks);

  if (variant === 'make') {
    const { tiles, target, pair } = makeTiles(tier, rng);
    const pairs = tiles.flatMap((_, i) => tiles.slice(i + 1).map((_, j) => [i, i + 1 + j] as const));
    return {
      kind: 'choice',
      prompt: {
        variant,
        line: `${GAP} + ${GAP} = ${target}`,
        spoken: `Two numbers that add up to ${target}`,
        tier,
        terms: 2,
        tiles,
        target,
      },
      options: pairs.map(([a, b]) => ({ id: pairId(a, b), label: `${tiles[a]} and ${tiles[b]}` })),
      correctId: pairId(...pair),
    };
  }

  if (variant === 'sign') {
    let equation = generateEquation(tier, rng);
    // 2 + 2 and 2 × 2 are both 4: only ask when a single sign fits.
    while (SIGNS.filter((op) => solve(equation.a, op, equation.b) === equation.answer).length > 1)
      equation = generateEquation(tier, rng);
    const { a, b, answer, op } = equation;
    return {
      kind: 'choice',
      prompt: {
        variant,
        line: `${a} ${GAP} ${b} = ${answer}`,
        spoken: `${a} blank ${b} equals ${answer}. Which sign is missing?`,
        tier,
        terms: 2,
        equation,
      },
      options: SIGNS.map((sign) => ({ id: sign, label: sign })),
      correctId: op,
    };
  }

  if (variant === 'missing') {
    const equation = generateLongEquation(tier, Math.min(terms, 3), rng);
    const words = equation.text.split(' ');
    const at = randInt(rng, 0, equation.terms - 1) * 2;
    const hidden = Number(words[at]);
    const line = words.map((w, i) => (i === at ? GAP : w)).join(' ');
    const say = words.map((w, i) => (i === at ? 'blank' : (SPOKEN_OP[w as Operator] ?? w))).join(' ');
    return {
      kind: 'choice',
      prompt: {
        variant,
        line: `${line} = ${equation.answer}`,
        spoken: `${say} equals ${equation.answer}. Which number is missing?`,
        tier,
        terms: equation.terms,
        equation,
      },
      options: numberOptions(hidden, rng),
      correctId: String(hidden),
    };
  }

  const equation = generateLongEquation(tier, terms, rng);
  return {
    kind: 'choice',
    prompt: {
      variant,
      line: `${equation.text} = ${GAP}`,
      spoken: `${equation.spoken} equals what?`,
      tier,
      terms,
      equation,
    },
    options: numberOptions(equation.answer, rng),
    correctId: String(equation.answer),
  };
}

function numberOptions(answer: number, rng: Rng) {
  return numericOptions(rng, answer, 4, distractorSpread(answer)).map((v) => ({ id: String(v), label: String(v) }));
}
