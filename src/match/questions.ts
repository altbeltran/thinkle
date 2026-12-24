import { generateColorMatchRound, hueBonus, type ColorMatchPrompt } from '@/games/logic/colorMatch';
import { generateColorMathRound, rainbowBonus, type ColorMathPrompt } from '@/games/logic/colorMath';
import { generateMathRushRound, mathRushBonus, type MathRushPrompt } from '@/games/logic/math';
import { generatePatternRound, type PatternPrompt } from '@/games/logic/patternLogic';
import { generateStroopRound } from '@/games/logic/stroop';
import { createRng, hashString } from '@/games/rng';
import type { ChoiceOption, ChoiceRound, Difficulty, GameId } from '@/games/types';

/**
 * The games friends can play together: the ones where every question is a choice. Digit
 * Vault and Star Snap must show the phone their answer first, so they stay offline.
 */
export const FRIEND_GAMES = [
  'math-rush',
  'color-math',
  'color-match',
  'stroop',
  'pattern-logic',
] as const satisfies readonly GameId[];
export type FriendGameId = (typeof FRIEND_GAMES)[number];

export function isFriendGame(id: unknown): id is FriendGameId {
  return (FRIEND_GAMES as readonly unknown[]).includes(id);
}

/** A question as it travels to a phone: nothing in it says which option is right. */
export interface PublicRound {
  prompt: unknown;
  options: ChoiceOption[];
}

/** Sent only after the question has been answered, so the player can learn from it. */
export interface Reveal {
  correctId: string;
  /** Pattern Path: the rule in words, and the number that belongs on a wrong stone. */
  rule?: string;
  fix?: number;
  /** Rainbow Math cards: the answer on each card, in order. */
  answers?: number[];
}

function makeRound(
  game: FriendGameId,
  difficulty: Difficulty,
  seed: number,
  index: number,
  previousId?: string,
): ChoiceRound<unknown> {
  const rng = createRng(hashString(`${seed}:${index}`));
  // Both players climb by question number, not by their own score, so they always get the same questions.
  switch (game) {
    case 'math-rush':
      return generateMathRushRound(difficulty, index, rng);
    case 'color-math':
      return generateColorMathRound(difficulty, index, rng);
    case 'color-match':
      return generateColorMatchRound(difficulty, rng, previousId, index);
    case 'stroop':
      return generateStroopRound(difficulty, rng, index);
    case 'pattern-logic':
      return generatePatternRound(difficulty, index, rng);
  }
}

export type Questions = (index: number) => ChoiceRound<unknown>;

/** Every question of one match. The same game, difficulty and seed always give the same list. */
export function matchQuestions(game: FriendGameId, difficulty: Difficulty, seed: number): Questions {
  const made: ChoiceRound<unknown>[] = [];
  return (index) => {
    while (made.length <= index) {
      made.push(makeRound(game, difficulty, seed, made.length, made[made.length - 1]?.correctId));
    }
    return made[index];
  };
}

/**
 * Copies only what the screen needs to draw the question. Written as a list of fields to
 * keep, so a new field is private until someone decides otherwise.
 *
 * In Hue Hunt and Ink Trick the question itself shows the color to name; that can't be hidden.
 * Their prompts hold nothing else about the answer, so they travel as they are.
 */
export function publicRound(game: FriendGameId, round: ChoiceRound<unknown>): PublicRound {
  const options = round.options;
  switch (game) {
    case 'math-rush': {
      const { variant, line, spoken, tier, terms, tiles, target } = round.prompt as MathRushPrompt;
      return { prompt: { variant, line, spoken, tier, terms, tiles, target }, options };
    }
    case 'color-math': {
      const { variant, equations, targetColorKey, paints, row, goal, drops } = round.prompt as ColorMathPrompt;
      return {
        prompt: {
          variant,
          equations: equations?.map(({ text, spoken, colorKey }) => ({ text, spoken, colorKey })),
          targetColorKey,
          paints,
          row,
          goal,
          drops,
        },
        options,
      };
    }
    case 'pattern-logic': {
      const { variant, items, missingIndex } = round.prompt as PatternPrompt;
      return { prompt: { variant, items, missingIndex }, options };
    }
    case 'color-match':
    case 'stroop':
      return { prompt: round.prompt, options };
  }
}

export function revealFor(game: FriendGameId, round: ChoiceRound<unknown>): Reveal {
  const reveal: Reveal = { correctId: round.correctId };
  if (game === 'pattern-logic') {
    const { rule, fix } = round.prompt as PatternPrompt;
    reveal.rule = rule;
    if (fix !== undefined) reveal.fix = fix;
  }
  if (game === 'color-math') {
    const { equations } = round.prompt as ColorMathPrompt;
    if (equations) reveal.answers = equations.map((e) => e.answer);
  }
  return reveal;
}

/** Puts a question and its reveal back together in the shape the game screens draw. */
export function toRound(round: PublicRound, reveal: Reveal | null): ChoiceRound<unknown> {
  let prompt = round.prompt as object;
  if (reveal?.rule !== undefined) prompt = { ...prompt, rule: reveal.rule, fix: reveal.fix };
  if (reveal?.answers) {
    const { equations } = prompt as ColorMathPrompt;
    prompt = { ...prompt, equations: equations?.map((e, i) => ({ ...e, answer: reveal.answers![i] })) };
  }
  return { kind: 'choice', prompt, options: round.options, correctId: reveal?.correctId ?? '' };
}

/** Extra points for harder questions, the same as offline. Speed earns nothing online, so distance costs nothing. */
export function questionBonus(game: FriendGameId, round: ChoiceRound<unknown>): number {
  switch (game) {
    case 'math-rush':
      return mathRushBonus(round.prompt as MathRushPrompt);
    case 'color-match':
      return hueBonus(round.prompt as ColorMatchPrompt);
    case 'color-math':
      return rainbowBonus(round.prompt as ColorMathPrompt);
    default:
      return 0;
  }
}
