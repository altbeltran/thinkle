import { getColor } from '@/games/colors';
import { generateColorMatchRound, type ColorMatchPrompt } from '@/games/logic/colorMatch';
import { generateColorMathRound, type ColorMathPrompt } from '@/games/logic/colorMath';
import { GAP, generateMathRushRound } from '@/games/logic/math';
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

function hueQuestion(round: ChoiceRound<ColorMatchPrompt>, rng: Rng): RivalQuestion {
  const { variant, colorKey, others } = round.prompt;
  const chip = (key: string): DeskToken => ({ text: colorName(key), chipKey: key });
  if (variant === 'all') {
    const name = colorName(colorKey!);
    return {
      prompt: [{ text: 'Pop every' }, chip(colorKey!)],
      right: { text: 'Popped them all' },
      wrong: { text: 'Popped another color' },
      spoken: `Pop every ${name.toLowerCase()} bubble.`,
    };
  }
  const answers = { right: chip(round.correctId), wrong: chip(slip(round, rng).id) };
  if (variant === 'mix') {
    const [a, b] = others!;
    return {
      prompt: [
        { text: '+', chipKey: a },
        { text: '= ?', chipKey: b },
      ],
      ...answers,
      spoken: `What do ${colorName(a).toLowerCase()} and ${colorName(b).toLowerCase()} make?`,
    };
  }
  if (variant === 'avoid') {
    return {
      prompt: [{ text: 'Not' }, ...others!.map((key) => ({ text: '', chipKey: key }))],
      ...answers,
      spoken: `Find the color that is not ${others!.map((key) => colorName(key).toLowerCase()).join(', ')}.`,
    };
  }
  const name = colorName(round.correctId);
  return {
    prompt: [variant === 'name' ? { text: `Find ${name}` } : { text: 'Which color?', chipKey: round.correctId }],
    ...answers,
    spoken: variant === 'name' ? `Find ${name.toLowerCase()}.` : `Which color is this? ${name}.`,
  };
}

function rainbowQuestion(round: ChoiceRound<ColorMathPrompt>, rng: Rng): RivalQuestion {
  const { variant, equations, targetColorKey, row, paints, goal, drops } = round.prompt;
  const wrong = slip(round, rng);
  if (variant === 'jar') {
    return {
      prompt: [{ text: `Fill to ${goal} with ${drops}` }],
      right: { text: `${goal}. Full!` },
      wrong: { text: 'Not quite full' },
      spoken: `Fill the jar to ${goal} with ${drops} drops.`,
    };
  }
  const answers = { right: { text: round.correctId }, wrong: { text: wrong.label } };
  if (variant === 'code') {
    const worth = (key: string) => paints!.find((p) => p.colorKey === key)!.value;
    return {
      prompt: row!.map((key, i) => ({ text: i === row!.length - 1 ? '= ?' : '+', chipKey: key })),
      ...answers,
      spoken: `${row!.map((key) => `${colorName(key)} ${worth(key)}`).join(' plus ')}.`,
    };
  }
  const target = equations!.find((e) => e.colorKey === targetColorKey)!;
  return {
    prompt: [{ text: `${target.text} = ?`, chipKey: target.colorKey }],
    ...answers,
    spoken: `The ${colorName(target.colorKey)} sum: ${target.spoken}.`,
  };
}

export function rivalQuestion(game: GameId, difficulty: Difficulty, correctSoFar: number, rng: Rng): RivalQuestion {
  switch (game) {
    case 'color-match': {
      const round = generateColorMatchRound(difficulty, rng, undefined, correctSoFar);
      return hueQuestion(round, rng);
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
      const { variant, line, spoken, target, tiles } = round.prompt;
      const label = (id: string) => ({ text: round.options.find((o) => o.id === id)!.label });
      return {
        prompt: [{ text: variant === 'make' ? `Make ${target}: ${tiles!.join(' ')}` : line.replace(GAP, '?') }],
        right: label(round.correctId),
        wrong: label(slip(round, rng).id),
        spoken,
      };
    }
    case 'color-math': {
      const round = generateColorMathRound(difficulty, correctSoFar, rng);
      return rainbowQuestion(round, rng);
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
      const { variant, items } = round.prompt;
      const label = (id: string): DeskToken => {
        const o = round.options.find((x) => x.id === id)!;
        return { text: o.label, chipKey: o.colorKey };
      };
      const answers = { right: label(round.correctId), wrong: label(slip(round, rng).id) };
      if (variant === 'shape') {
        // The last few shapes are enough to follow along.
        const row = items.slice(-4).map((v) => (v === null ? { text: '?' } : { text: '', chipKey: String(v) }));
        return { prompt: row, ...answers, spoken: 'Which shape is missing on the path?' };
      }
      const row = items.map((v) => (v === null ? '?' : String(v))).join(', ');
      return {
        prompt: [{ text: variant === 'odd' ? `Odd one: ${row}` : row }],
        ...answers,
        spoken: variant === 'odd' ? `One number is wrong: ${row}.` : `Pattern ${row.replace('?', 'blank')}.`,
      };
    }
    case 'reaction-rush': {
      const stars = randInt(rng, difficulty === 'easy' ? 3 : 4, difficulty === 'hard' ? 7 : 5);
      return {
        // Short, to stand side by side on small phones.
        prompt: [{ text: `Find ${stars} stars` }],
        right: { text: `All ${stars}` },
        wrong: { text: rng() < 0.5 ? 'Missed 1' : 'A cloud' },
        spoken: `Remember ${stars} stars.`,
      };
    }
  }
}
