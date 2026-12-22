import { getColor } from '@/games/colors';
import { generateColorMatchRound } from '@/games/logic/colorMatch';
import { generateColorMathRound } from '@/games/logic/colorMath';
import { generateMathRushRound } from '@/games/logic/math';
import { MEMORY_MAX_LENGTH, MEMORY_START_LENGTH, chunkDigits, generateSequence } from '@/games/logic/numberMemory';
import { generatePatternRound } from '@/games/logic/patternLogic';
import { generateStroopRound } from '@/games/logic/stroop';
import { pick, randInt } from '@/games/rng';
import type { ChoiceRound, Difficulty, GameId, Rng } from '@/games/types';

/**
 * The rival's own questions, so players can watch the bot think and answer.
 *
 * They come from the very same round generators the player uses, at the rival's
 * difficulty, so the bot plays the same game — it just gets its own questions
 * (sharing the player's question would give the answer away).
 */

/** One piece of a question or answer: plain text, a color word printed in ink, or a color chip. */
export interface DeskToken {
  text: string;
  /** Paint the text in this game color (Ink Trick words). */
  inkKey?: string;
  /** Show a color chip with this game color before the text. */
  chipKey?: string;
}

export interface RivalQuestion {
  /** Short prompt: what the rival is looking at. */
  prompt: DeskToken[];
  /** What it answers when it gets it right… */
  right: DeskToken;
  /** …and the slip it makes when it doesn't. */
  wrong: DeskToken;
  /** A one-line plain-language version for screen readers. */
  spoken: string;
}

const colorName = (key: string) => getColor(key).name;

/** A wrong option from a choice round (the kind of slip a real player would make). */
function slip<T>(round: ChoiceRound<T>, rng: Rng) {
  return pick(
    rng,
    round.options.filter((o) => o.id !== round.correctId),
  );
}

/** Changes one digit, like a real memory slip. */
function misremember(sequence: string, rng: Rng): string {
  const i = randInt(rng, 0, sequence.length - 1);
  const d = (Number(sequence[i]) + randInt(rng, 1, 9)) % 10;
  return `${sequence.slice(0, i)}${d}${sequence.slice(i + 1)}`;
}

export function rivalQuestion(game: GameId, difficulty: Difficulty, correctSoFar: number, rng: Rng): RivalQuestion {
  switch (game) {
    case 'color-match': {
      const round = generateColorMatchRound(difficulty, rng, undefined, correctSoFar);
      const name = colorName(round.correctId);
      const wrong = slip(round, rng).id;
      return {
        prompt: [{ text: 'Which color?', chipKey: round.correctId }],
        right: { text: name, chipKey: round.correctId },
        wrong: { text: colorName(wrong), chipKey: wrong },
        spoken: `Which color is this? ${name}.`,
      };
    }
    case 'stroop': {
      const round = generateStroopRound(difficulty, rng, correctSoFar);
      const { wordKey, inkKey, ask, paintKey } = round.prompt;
      const wrong = slip(round, rng).id;
      return {
        prompt: [
          { text: colorName(wordKey).toUpperCase(), inkKey },
          paintKey ? { text: `${ask}?`, chipKey: paintKey } : { text: `${ask}?` },
        ],
        right: { text: colorName(round.correctId), chipKey: round.correctId },
        wrong: { text: colorName(wrong), chipKey: wrong },
        spoken: `The word ${colorName(wordKey)} in ${colorName(inkKey)} ink${
          paintKey ? ` on ${colorName(paintKey).toLowerCase()} paint` : ''
        }. Name the ${ask}.`,
      };
    }
    case 'math-rush': {
      const round = generateMathRushRound(difficulty, correctSoFar, rng);
      const { text, spoken } = round.prompt.equation;
      return {
        prompt: [{ text: `${text} = ?` }],
        right: { text: round.correctId },
        wrong: { text: slip(round, rng).label },
        spoken: `${spoken} equals what?`,
      };
    }
    case 'color-math': {
      const round = generateColorMathRound(difficulty, correctSoFar, rng);
      const target = round.prompt.equations.find((e) => e.colorKey === round.prompt.targetColorKey)!;
      return {
        prompt: [{ text: `${target.text} = ?`, chipKey: target.colorKey }],
        right: { text: round.correctId },
        wrong: { text: slip(round, rng).label },
        spoken: `The ${colorName(target.colorKey)} sum: ${target.spoken}.`,
      };
    }
    case 'number-memory': {
      const length = Math.min(MEMORY_START_LENGTH[difficulty] + Math.floor(correctSoFar / 2), MEMORY_MAX_LENGTH);
      const sequence = generateSequence(length, rng);
      return {
        prompt: [{ text: chunkDigits(sequence).join(' ') }],
        right: { text: chunkDigits(sequence).join(' ') },
        wrong: { text: chunkDigits(misremember(sequence, rng)).join(' ') },
        spoken: `Remember ${sequence.split('').join(' ')}.`,
      };
    }
    case 'pattern-logic': {
      const round = generatePatternRound(difficulty, correctSoFar, rng);
      const row = round.prompt.items.map((v) => (v === null ? '?' : String(v))).join(', ');
      return {
        prompt: [{ text: row }],
        right: { text: round.correctId },
        wrong: { text: slip(round, rng).label },
        spoken: `Pattern ${row.replace('?', 'blank')}.`,
      };
    }
    case 'reaction-rush': {
      const stars = randInt(rng, difficulty === 'easy' ? 3 : 4, difficulty === 'hard' ? 7 : 5);
      return {
        prompt: [{ text: `Remember ${stars} stars` }],
        right: { text: `Found all ${stars}` },
        wrong: { text: rng() < 0.5 ? 'Missed one' : 'Tapped a cloud' },
        spoken: `Remember ${stars} stars.`,
      };
    }
  }
}
