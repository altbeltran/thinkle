import { create } from 'zustand';

import type { SessionResult } from '@/games/types';
import type { SessionOutcome } from '@/progression/profile';
import type { DuelOutcome } from '@/duel/rules';
import type { StoryOutcome } from '@/story/rules';

/** In-memory hand-off from a finished game to the results screen. Not persisted. */
interface LastSessionStore {
  result: SessionResult | null;
  outcome: SessionOutcome | null;
  /** Set when the round was a story level. */
  story: StoryOutcome | null;
  /** Set when the round was a duel against a rival bot. */
  duel: DuelOutcome | null;
  setLast: (
    result: SessionResult,
    outcome: SessionOutcome,
    extra?: { story?: StoryOutcome; duel?: DuelOutcome },
  ) => void;
}

export const useLastSession = create<LastSessionStore>()((set) => ({
  result: null,
  outcome: null,
  story: null,
  duel: null,
  setLast: (result, outcome, extra) => set({ result, outcome, story: extra?.story ?? null, duel: extra?.duel ?? null }),
}));
