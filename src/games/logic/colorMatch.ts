import { colorsFor, getColor } from '../colors';
import { pick, sample, shuffle } from '../rng';
import { stageFor } from '../scoring';
import type { ChoiceRound, Difficulty, Rng } from '../types';

/**
 * Hue Hunt
 *  - "swatch": a color blob is shown, choose its name.
 *  - "name":   a color name is shown, choose the matching swatch.
 */
export interface ColorMatchPrompt {
  variant: 'swatch' | 'name';
  colorKey: string;
}

const OPTION_COUNT: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 6 };

/**
 * Gets harder inside a round: from level 2 more options appear (up to the whole
 * palette), and on Easy color names start mixing in from level 3.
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
  const candidates = pool.filter((c) => c.key !== previousKey);
  const target = pick(rng, candidates.length ? candidates : pool);
  const namesAllowed = difficulty !== 'easy' || stage >= 3;
  const variant: ColorMatchPrompt['variant'] = namesAllowed && rng() < 0.5 ? 'name' : 'swatch';
  const distractors = sample(
    rng,
    pool.filter((c) => c.key !== target.key),
    optionCount - 1,
  );
  const options = shuffle(rng, [target, ...distractors]).map((c) => ({
    id: c.key,
    label: getColor(c.key).name,
    colorKey: c.key,
  }));
  return { kind: 'choice', prompt: { variant, colorKey: target.key }, options, correctId: target.key };
}
