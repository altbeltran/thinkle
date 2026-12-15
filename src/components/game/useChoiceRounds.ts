import { useCallback, useEffect, useRef, useState } from 'react';

import type { ChoiceRound } from '@/games/types';
import type { AnswerExtra } from './types';

export type OptionState = 'idle' | 'correct' | 'wrong' | 'reveal' | 'dimmed';

interface Options {
  correctDelayMs?: number;
  wrongDelayMs?: number;
  bonus?: (round: ChoiceRound<unknown>) => number;
}

/**
 * Shared engine for multiple-choice games:
 *  - one answer per round (double taps are ignored),
 *  - shows the right answer after a miss so players learn,
 *  - moves on automatically after a short pause,
 *  - measures how long each answer took (paused time excluded) for the speed bonus,
 *  - cleans up its timeout on unmount.
 */
export function useChoiceRounds<P>(
  generate: () => ChoiceRound<P>,
  onAnswer: (correct: boolean, extra?: AnswerExtra) => void,
  paused: boolean,
  { correctDelayMs = 450, wrongDelayMs = 1000, bonus }: Options = {},
) {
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
      onAnswer(correct, { answerMs, ...(bonus ? { bonus: bonus(round as ChoiceRound<unknown>) } : {}) });
      timeout.current = setTimeout(
        () => {
          setRound(generateRef.current());
          setRoundKey((k) => k + 1);
          setPicked(null);
          locked.current = false;
        },
        correct ? correctDelayMs : wrongDelayMs,
      );
    },
    [round, paused, onAnswer, bonus, correctDelayMs, wrongDelayMs],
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
