import { createContext, use, useCallback, useEffect, useRef, useState } from 'react';

import { DEFAULT_PAUSE_MS, type AnswerPause } from '@/games/pace';
import type { ChoiceRound } from '@/games/types';
import type { AnswerExtra } from './types';

/** `picked`: chosen, and waiting for the match server to say whether it's right. */
export type OptionState = 'idle' | 'picked' | 'correct' | 'wrong' | 'reveal' | 'dimmed';

interface Options {
  /** How long the answer shows before the next question. */
  pause?: AnswerPause;
  bonus?: (round: ChoiceRound<unknown>) => number;
  /** How many taps the answer takes, for games where that differs. */
  taps?: (round: ChoiceRound<unknown>) => number;
}

export interface ChoiceRounds<P> {
  round: ChoiceRound<P>;
  roundKey: number;
  picked: string | null;
  answer: (id: string) => void;
  stateOf: (id: string) => OptionState;
  /** True once the right answer may be shown. */
  answered: boolean;
  wasCorrect: boolean;
}

/** In a match against a friend, the questions and answers come from the server instead of this phone. */
export const OnlineRounds = createContext<ChoiceRounds<unknown> | null>(null);

/** Rounds for a choice game: made on this phone, or by the server when inside an online match. */
export function useChoiceRounds<P>(
  generate: () => ChoiceRound<P>,
  onAnswer: (correct: boolean, extra?: AnswerExtra) => void,
  paused: boolean,
  options: Options = {},
): ChoiceRounds<P> {
  const online = use(OnlineRounds);
  const local = useLocalRounds(generate, onAnswer, paused, options);
  return (online as ChoiceRounds<P> | null) ?? local;
}

/**
 * Shared engine for multiple-choice games:
 *  - one answer per round (double taps are ignored),
 *  - shows the right answer after a miss so players learn,
 *  - moves on automatically after a short pause,
 *  - measures how long each answer took (paused time excluded) for the speed bonus,
 *  - cleans up its timeout on unmount.
 */
function useLocalRounds<P>(
  generate: () => ChoiceRound<P>,
  onAnswer: (correct: boolean, extra?: AnswerExtra) => void,
  paused: boolean,
  { pause = DEFAULT_PAUSE_MS, bonus, taps }: Options,
): ChoiceRounds<P> {
  const [round, setRound] = useState<ChoiceRound<P>>(() => generate());
  const [picked, setPicked] = useState<string | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const locked = useRef(false);
  const shownAt = useRef<number | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generateRef = useRef(generate);
  useEffect(() => {
    generateRef.current = generate;
  });

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  // The answer clock starts when a round appears, and restarts after a pause.
  useEffect(() => {
    shownAt.current = paused ? null : Date.now();
  }, [roundKey, paused]);

  const answer = useCallback(
    (id: string) => {
      if (locked.current || paused) return;
      locked.current = true;
      setPicked(id);
      const correct = id === round.correctId;
      const answerMs = shownAt.current === null ? undefined : Date.now() - shownAt.current;
      const asked = round as ChoiceRound<unknown>;
      onAnswer(correct, { answerMs, bonus: bonus?.(asked), taps: taps?.(asked) });
      timeout.current = setTimeout(
        () => {
          setRound(generateRef.current());
          setRoundKey((k) => k + 1);
          setPicked(null);
          locked.current = false;
        },
        correct ? pause.right : pause.wrong,
      );
    },
    [round, paused, onAnswer, bonus, taps, pause],
  );

  const stateOf = (id: string): OptionState => {
    if (picked === null) return 'idle';
    if (id === picked) return id === round.correctId ? 'correct' : 'wrong';
    if (id === round.correctId) return 'reveal';
    return 'dimmed';
  };

  return {
    round,
    roundKey,
    picked,
    answer,
    stateOf,
    answered: picked !== null,
    wasCorrect: picked === round.correctId,
  };
}
