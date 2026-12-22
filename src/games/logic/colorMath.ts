import { colorsFor } from '../colors';
import { numericOptions, sample, shuffle } from '../rng';
import { rampTier } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';
import { distractorSpread, generateLongEquation, type Equation } from './math';

/**
 * Rainbow Math — several equations appear, each on its own colored card.
 * Mo asks for one color; the player solves *that* equation. Answers to the
 * other equations are offered as tempting distractors.
 */
export interface ColoredEquation extends Equation {
  colorKey: string;
}

export interface ColorMathPrompt {
  equations: ColoredEquation[];
  targetColorKey: string;
}

const EQUATION_COUNT: Record<Difficulty, number> = { easy: 2, medium: 3, hard: 3 };
const START_TIER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 3 };

/** Every this many correct answers in a round, each card's sum gains one more number. */
export const RAINBOW_LONGER_EVERY: Record<Difficulty, number> = { easy: 10, medium: 8, hard: 6 };
export const RAINBOW_MAX_TERMS: Record<Difficulty, number> = { easy: 3, medium: 3, hard: 4 };

export function rainbowTerms(difficulty: Difficulty, correctSoFar: number): number {
  return Math.min(2 + Math.floor(correctSoFar / RAINBOW_LONGER_EVERY[difficulty]), RAINBOW_MAX_TERMS[difficulty]);
}

export function generateColorMathRound(
  difficulty: Difficulty,
  correctSoFar: number,
  rng: Rng,
): ChoiceRound<ColorMathPrompt> {
  const tier = Math.min(rampTier(START_TIER[difficulty], correctSoFar, 8, 1), 5);
  const terms = rainbowTerms(difficulty, correctSoFar);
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

  const target = equations[Math.floor(rng() * equations.length)];
  const traps = equations.filter((e) => e !== target).map((e) => e.answer);
  const values = new Set<number>([target.answer, ...traps]);
  for (const v of numericOptions(rng, target.answer, 6, distractorSpread(target.answer))) {
    if (values.size >= 4) break;
    values.add(v);
  }

  return {
    kind: 'choice',
    prompt: { equations, targetColorKey: target.colorKey },
    options: shuffle(rng, [...values]).map((v) => ({ id: String(v), label: String(v) })),
    correctId: String(target.answer),
  };
}
