import type { Difficulty, GameId, GameMode, Rng, SessionResult } from './types';
import { pick } from './rng';

export const BASE_POINTS: Record<Difficulty, number> = { easy: 10, medium: 15, hard: 20 };

/** Streak needed for each combo multiplier: ×2 at 5 in a row, ×3 at 10, ×4 at 20. */
export const COMBO_STEPS = [5, 10, 20] as const;

export interface SessionState {
  score: number;
  correct: number;
  attempts: number;
  streak: number;
  bestStreak: number;
  reactionTimes: number[];
  longestSequence: number;
  /** Bonus seconds already earned this round (timed modes), in ms. */
  bonusTimeMs: number;
}

export function initialSession(): SessionState {
  return {
    score: 0,
    correct: 0,
    attempts: 0,
    streak: 0,
    bestStreak: 0,
    reactionTimes: [],
    longestSequence: 0,
    bonusTimeMs: 0,
  };
}

/** Combo multiplier for the current streak: 1, 2, 3 or 4. */
export function comboMultiplier(streak: number): number {
  let m = 1;
  for (const step of COMBO_STEPS) if (streak >= step) m += 1;
  return m;
}

/** Points for one correct answer: (base + bonus) × combo. */
export function pointsFor(difficulty: Difficulty, streak: number, extraBonus = 0): number {
  return (BASE_POINTS[difficulty] + Math.max(0, Math.round(extraBonus))) * comboMultiplier(streak);
}

/** Quick answers in choice games earn a little extra: +5 under 1.2 s, +2 under 2 s. */
export function speedBonus(answerMs: number | undefined): number {
  if (answerMs === undefined || answerMs < 0) return 0;
  if (answerMs <= 1200) return 5;
  if (answerMs <= 2000) return 2;
  return 0;
}

/**
 * In-round level (1–5) shown to the player. Every `every` correct answers the
 * round gets a little harder; games read this to speed up or add options.
 */
export const MAX_STAGE = 5;
export function stageFor(correctSoFar: number, every = 6): number {
  return Math.min(1 + Math.floor(Math.max(0, correctSoFar) / every), MAX_STAGE);
}

/** Timed rounds: every 5 in a row adds 3 s to the clock, up to 15 s per round. */
export const TIME_BONUS_MS = 3000;
export const MAX_TIME_BONUS_MS = 15000;
export const TIME_BONUS_EVERY = 5;

/** Solo rounds: every this many questions, one is golden and worth double. Everyone can see it coming. */
export const GOLDEN_EVERY = 7;
/** `asked` counts the questions already answered, right or wrong. */
export function isGolden(asked: number): boolean {
  return asked % GOLDEN_EVERY === GOLDEN_EVERY - 1;
}

export interface AnswerInput {
  correct: boolean;
  difficulty: Difficulty;
  /** Game-specific bonus (speed, sequence length...). Never negative. */
  bonus?: number;
  reactionMs?: number;
  sequenceLength?: number;
  /** A golden question: the points count twice. */
  golden?: boolean;
}

/**
 * Applies one answer. Wrong answers never subtract points — they only reset the streak.
 */
export function applyAnswer(state: SessionState, input: AnswerInput): SessionState {
  const attempts = state.attempts + 1;
  if (!input.correct) {
    return { ...state, attempts, streak: 0 };
  }
  const streak = state.streak + 1;
  return {
    ...state,
    score: state.score + pointsFor(input.difficulty, streak, input.bonus) * (input.golden ? 2 : 1),
    correct: state.correct + 1,
    attempts,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    reactionTimes: input.reactionMs !== undefined ? [...state.reactionTimes, input.reactionMs] : state.reactionTimes,
    longestSequence: Math.max(state.longestSequence, input.sequenceLength ?? 0),
  };
}

export interface AnswerEvents {
  /** Points just earned (0 for a miss). */
  gained: number;
  /** New combo multiplier when one was just reached. */
  comboUp?: number;
  /** New in-round level when one was just reached. */
  stageUp?: number;
  /** Bonus time earned by this answer (timed rounds only). */
  timeBonusMs?: number;
}

/**
 * Compares the session before and after an answer and reports the moments worth
 * celebrating. Pure, so the game screen only has to play sounds and animations.
 */
export function answerEvents(prev: SessionState, next: SessionState, timed: boolean): AnswerEvents {
  const events: AnswerEvents = { gained: next.score - prev.score };
  if (next.streak > prev.streak) {
    const before = comboMultiplier(prev.streak);
    const after = comboMultiplier(next.streak);
    if (after > before) events.comboUp = after;
    if (timed && next.streak % TIME_BONUS_EVERY === 0 && prev.bonusTimeMs + TIME_BONUS_MS <= MAX_TIME_BONUS_MS) {
      events.timeBonusMs = TIME_BONUS_MS;
    }
  }
  const stageBefore = stageFor(prev.correct);
  const stageAfter = stageFor(next.correct);
  if (stageAfter > stageBefore) events.stageUp = stageAfter;
  return events;
}

export function accuracy(correct: number, attempts: number): number {
  if (attempts <= 0) return 0;
  return Math.round((correct / attempts) * 100);
}

export function average(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export function finalizeSession(
  state: SessionState,
  meta: { gameId: GameId; mode: GameMode; difficulty: Difficulty; durationMs: number; finishedAt: number },
): SessionResult {
  return {
    ...meta,
    score: state.score,
    correct: state.correct,
    attempts: state.attempts,
    accuracy: accuracy(state.correct, state.attempts),
    bestStreak: state.bestStreak,
    avgReactionMs: average(state.reactionTimes),
    longestSequence: state.longestSequence || undefined,
  };
}

/**
 * Difficulty ramps up inside a session: every `every` correct answers moves one tier
 * up, at most `maxSteps` tiers above the starting tier.
 */
export function rampTier(startTier: number, correctSoFar: number, every = 6, maxSteps = 2): number {
  return startTier + Math.min(Math.floor(correctSoFar / every), maxSteps);
}

const PRAISE = ['Great job!', 'Amazing!', 'Brilliant!', 'You got it!', 'Super!', 'Nice one!'];
const ENCOURAGE = ['Keep going!', 'Nice try!', 'Almost!', "You've got this!", 'Good thinking!'];

export function feedbackFor(correct: boolean, streak: number, rng: Rng): string {
  if (!correct) return pick(rng, ENCOURAGE);
  if (streak >= 10) return 'Unstoppable!';
  if (streak >= 5) return 'On a roll!';
  return pick(rng, PRAISE);
}

export interface ResultMessage {
  title: string;
  body: string;
  mood: 'excited' | 'happy' | 'encouraging' | 'curious';
}

/** Always positive — low scores get encouragement, never criticism. */
export function resultMessage(result: Pick<SessionResult, 'accuracy' | 'attempts'>): ResultMessage {
  if (result.attempts === 0) {
    return { title: 'Ready when you are!', body: 'Jump back in any time — Mo will be here.', mood: 'curious' };
  }
  if (result.accuracy >= 90) {
    return { title: 'Brain superstar!', body: 'Sharp, speedy and spot on. Wonderful!', mood: 'excited' };
  }
  if (result.accuracy >= 70) {
    return { title: 'Amazing work!', body: 'Great focus — keep that rhythm going!', mood: 'happy' };
  }
  if (result.accuracy >= 50) {
    return { title: 'Great effort!', body: 'Lots of good answers. Practice makes progress!', mood: 'happy' };
  }
  return {
    title: 'Way to keep trying!',
    body: 'Every try helps your brain learn. Want to give it another go?',
    mood: 'encouraging',
  };
}
