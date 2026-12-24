import type { GameId } from './types';

export interface AnswerPause {
  right: number;
  wrong: number;
}

/**
 * How long a choice game shows the answer before the next question, in ms. The screens wait
 * this long, and the match server holds players to it.
 */
export const DEFAULT_PAUSE_MS = { right: 450, wrong: 1000 };

export const ANSWER_PAUSE_MS = {
  'color-math': { right: 450, wrong: 1300 },
  // Leave time to read the rule.
  'pattern-logic': { right: 1000, wrong: 1900 },
} satisfies Partial<Record<GameId, AnswerPause>>;

export function answerPauseMs(game: GameId, correct: boolean): number {
  const pause = (ANSWER_PAUSE_MS as Partial<Record<GameId, AnswerPause>>)[game] ?? DEFAULT_PAUSE_MS;
  return correct ? pause.right : pause.wrong;
}
