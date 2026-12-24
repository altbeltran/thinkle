import { numericOptions, pick, randInt } from '../rng';
import type { ChoiceRound, Difficulty, Rng } from '../types';
import { GAP, distractorSpread, type Equation, type MathRushPrompt } from './math';

/**
 * Peso puzzles for Fiesta Land and Lantern Bay: Sum Sprint with a story around it.
 *  - fare:   passing the jeepney fare for a few riders (later: the change from a bill)
 *  - basket: adding up sari-sari store shopping
 *  - change: working out the change ("sukli")
 */
export type MarketPuzzle = 'fare' | 'basket' | 'change';

export interface MarketPrompt extends MathRushPrompt {
  equation: Equation;
  /** The little story above the sum. */
  question: string;
}

const START: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };
/** Every this many right answers the puzzles step up, to a cap of 3. */
const STEP_EVERY = 6;
const TOP_TIER = 3;

export function marketTier(difficulty: Difficulty, correctSoFar: number): number {
  return Math.min(START[difficulty] + Math.floor(correctSoFar / STEP_EVERY), TOP_TIER);
}

const peso = (n: number) => `₱${n}`;
const say = (n: number) => `${n} pesos`;

interface Sum {
  question: string;
  a: number;
  b: number;
  op: Equation['op'];
  answer: number;
  text: string;
  spoken: string;
  terms: number;
}

/** The smallest bill that covers the total, so change is always more than zero. */
function billFor(total: number): number {
  return [20, 50, 100, 200, 500, 1000].find((bill) => bill > total)!;
}

function fare(tier: number, rng: Rng): Sum {
  const riders = randInt(rng, 2, tier === 0 ? 3 : 5);
  const each = tier === 0 ? randInt(rng, 10, 13) : randInt(rng, 11, tier === 1 ? 15 : 18);
  const total = riders * each;
  if (tier < 2) {
    return {
      question: `${riders} riders, ${peso(each)} each. What’s the fare?`,
      a: riders,
      b: each,
      op: '×',
      answer: total,
      text: `${riders} × ${peso(each)}`,
      spoken: `${riders} times ${say(each)}`,
      terms: 2,
    };
  }
  const bill = billFor(total);
  return {
    question: `Pay for ${riders} riders with ${peso(bill)}. How much change?`,
    a: bill,
    b: total,
    op: '−',
    answer: bill - total,
    text: `${peso(bill)} − ${riders} × ${peso(each)}`,
    spoken: `${say(bill)} minus ${riders} times ${say(each)}`,
    terms: 3,
  };
}

function prices(tier: number, count: number, rng: Rng): number[] {
  const max = [20, 40, 60, 90][tier];
  // Shop prices: mostly round numbers at first, any number later.
  return Array.from({ length: count }, () => (tier === 0 ? randInt(rng, 1, max / 5) * 5 : randInt(rng, 5, max)));
}

function basket(tier: number, rng: Rng): Sum {
  const items = prices(tier, tier === 0 ? 2 : tier === 3 ? 4 : 3, rng);
  return {
    question: `${items.length} things in the basket. What’s the total?`,
    a: items[0],
    b: items[1],
    op: '+',
    answer: items.reduce((sum, n) => sum + n, 0),
    text: items.map(peso).join(' + '),
    spoken: items.map(say).join(' plus '),
    terms: items.length,
  };
}

function change(tier: number, rng: Rng): Sum {
  const items = prices(tier, tier < 2 ? 1 : 2, rng);
  const total = items.reduce((sum, n) => sum + n, 0);
  const bills = [20, 50, 100, 200, 500].filter((bill) => bill > total && bill <= total * 4 + 20);
  const bill = bills.length > 0 ? pick(rng, bills) : billFor(total);
  return {
    question: `You pay with ${peso(bill)}. How much change?`,
    a: bill,
    b: items[0],
    op: '−',
    answer: bill - total,
    text: [bill, ...items].map(peso).join(' − '),
    spoken: [bill, ...items].map(say).join(' minus '),
    terms: items.length + 1,
  };
}

const MAKERS: Record<MarketPuzzle, (tier: number, rng: Rng) => Sum> = { fare, basket, change };

export function generateMarketRound(
  puzzle: MarketPuzzle,
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<MarketPrompt> {
  const tier = marketTier(difficulty, correctSoFar);
  const { question, ...equation } = MAKERS[puzzle](tier, rng);
  const values = numericOptions(rng, equation.answer, 4, distractorSpread(equation.answer));
  return {
    kind: 'choice',
    prompt: {
      variant: 'solve',
      line: `${equation.text} = ${GAP}`,
      spoken: `${equation.spoken} equals what?`,
      equation,
      question,
      tier,
      terms: equation.terms,
    },
    options: values.map((v) => ({ id: String(v), label: peso(v) })),
    correctId: String(equation.answer),
  };
}
