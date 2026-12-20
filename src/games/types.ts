export type GameId =
  'color-match' | 'stroop' | 'math-rush' | 'color-math' | 'number-memory' | 'pattern-logic' | 'reaction-rush';

export type Difficulty = 'easy' | 'medium' | 'hard';

/**
 * Rush is the one timed mode players can pick: a survival clock (see rush.ts) where right
 * answers refill it, refills shrink over time, and it drains faster as you level up.
 * timed30/timed60 and practice (no clock) are no longer offered but are kept so older saved
 * results and personal bests still load.
 */
export type GameMode = 'timed30' | 'timed60' | 'rush' | 'practice' | 'story' | 'duel';

/** Modes that keep personal-best records. Story levels have their own stars instead. */
export type RecordMode = 'timed30' | 'timed60' | 'rush';
export function isRecordMode(mode: GameMode): mode is RecordMode {
  return mode === 'timed30' || mode === 'timed60' || mode === 'rush';
}

export const MODE_DURATION_MS: Record<GameMode, number | null> = {
  timed30: 30_000,
  timed60: 60_000,
  rush: 15_000, // RUSH_START_MS
  practice: null, // legacy
  story: null, // each story level sets its own time
  duel: null, // DUEL_TIME_MS
};

export type Rng = () => number;

/** A multiple-choice option. `label` is always present so answers never rely on color alone. */
export interface ChoiceOption {
  id: string;
  label: string;
  /** Optional game color key (see colors.ts) used to tint or illustrate the option. */
  colorKey?: string;
}

export interface ChoiceRound<TPrompt> {
  kind: 'choice';
  prompt: TPrompt;
  options: ChoiceOption[];
  correctId: string;
}

/** Final numbers produced by a finished game session. */
export interface SessionResult {
  gameId: GameId;
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  correct: number;
  attempts: number;
  accuracy: number;
  bestStreak: number;
  durationMs: number;
  /** Star Snap: average reaction time of successful taps. */
  avgReactionMs?: number;
  /** Digit Vault: longest sequence remembered. */
  longestSequence?: number;
  finishedAt: number;
}
