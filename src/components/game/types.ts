import type { Difficulty } from '@/games/types';
import type { Hue } from '@/theme/tokens';

export interface AnswerExtra {
  bonus?: number;
  /** How long the player took to answer a choice round (ms). Earns the speed bonus. */
  answerMs?: number;
  reactionMs?: number;
  sequenceLength?: number;
}

/** Props every game's play area receives from the game screen. */
export interface GameBodyProps {
  difficulty: Difficulty;
  practice: boolean;
  /** True while the pause overlay or leave dialog is showing: freeze all timers and input. */
  paused: boolean;
  /** Correct answers so far this round, used for in-round difficulty ramps. */
  correctSoFar: number;
  colorHelper: boolean;
  hue: Hue;
  onAnswer: (correct: boolean, extra?: AnswerExtra) => void;
}
