import { DUEL_TIME_MS, type DuelResultKind } from '@/duel/rules';
import { answerPauseMs } from '@/games/pace';
import type { Difficulty } from '@/games/types';
import { matchQuestions, questionBonus, revealFor, type FriendGameId, type Questions, type Reveal } from './questions';
import { friendTug, otherSide, pull, tugResult, type Side, type Tug } from './tug';

/**
 * One match between two people, as a plain state machine: no network, no timers, no clock of
 * its own. Whoever runs it (the server, or a test) passes in the time.
 */

/** Nobody reads a question and taps an answer faster than this. */
export const MIN_THINK_MS = 200;
/** An answer sent just before the end still counts if it lands within this long after it. */
export const LATE_ANSWER_MS = 400;

export interface MatchSetup {
  game: FriendGameId;
  difficulty: Difficulty;
  /** Decides every question. Never leaves the server. */
  seed: number;
  startsAt: number;
  durationMs?: number;
}

export type MatchEnd = 'time' | 'knockout' | 'left' | 'abandoned';

export interface MatchOver {
  reason: MatchEnd;
  /** Null when the match was abandoned by both. */
  winner: Side | 'draw' | null;
  at: number;
}

export interface Match {
  setup: Required<MatchSetup>;
  questions: Questions;
  tug: Tug;
  /** The question each side is on. */
  next: Record<Side, number>;
  /** The earliest moment each side could honestly answer that question. */
  openAt: Record<Side, number>;
  over: MatchOver | null;
}

export function createMatch(setup: MatchSetup): Match {
  const first = setup.startsAt + MIN_THINK_MS;
  return {
    setup: { durationMs: DUEL_TIME_MS, ...setup },
    questions: matchQuestions(setup.game, setup.difficulty, setup.seed),
    tug: friendTug(),
    next: { a: 0, b: 0 },
    openAt: { a: first, b: first },
    over: null,
  };
}

export function endsAt(match: Match): number {
  return match.setup.startsAt + match.setup.durationMs;
}

export interface Verdict {
  index: number;
  picked: string;
  correct: boolean;
  reveal: Reveal;
  hit: number;
}

export type AnswerOutcome =
  /** Not a possible answer right now (wrong question, unknown option, match over). Nothing changes. */
  | { kind: 'ignored' }
  /** Faster than anyone could be. Nothing changes; try again after `waitMs`. */
  | { kind: 'early'; waitMs: number }
  | { kind: 'scored'; match: Match; verdict: Verdict };

export function answerMatch(match: Match, side: Side, index: number, optionId: string, now: number): AnswerOutcome {
  if (match.over || index !== match.next[side] || now > endsAt(match) + LATE_ANSWER_MS) return { kind: 'ignored' };
  const { game, difficulty } = match.setup;
  const round = match.questions(index);
  if (!round.options.some((o) => o.id === optionId)) return { kind: 'ignored' };
  if (now < match.openAt[side]) return { kind: 'early', waitMs: match.openAt[side] - now };

  const correct = optionId === round.correctId;
  const { tug, hit } = pull(match.tug, side, { correct, difficulty, bonus: questionBonus(game, round) });
  const result = tugResult(tug, side, false);
  return {
    kind: 'scored',
    match: {
      ...match,
      tug,
      next: { ...match.next, [side]: index + 1 },
      openAt: { ...match.openAt, [side]: now + answerPauseMs(game, correct) + MIN_THINK_MS },
      over: result ? { reason: 'knockout', winner: winnerFrom(result, side), at: now } : null,
    },
    verdict: { index, picked: optionId, correct, reveal: revealFor(game, round), hit },
  };
}

function winnerFrom(result: DuelResultKind, side: Side): Side | 'draw' {
  return result === 'draw' ? 'draw' : result === 'win' ? side : otherSide(side);
}

/** Time is up: whoever has more power wins. */
export function timeUp(match: Match, now: number): Match {
  if (match.over) return match;
  return { ...match, over: { reason: 'time', winner: winnerFrom(tugResult(match.tug, 'a', true)!, 'a'), at: now } };
}

/** `side` left or stayed away too long, so the player who stayed wins. */
export function forfeit(match: Match, side: Side, now: number): Match {
  return match.over ? match : { ...match, over: { reason: 'left', winner: otherSide(side), at: now } };
}

/** Both are gone: nobody wins. */
export function abandon(match: Match, now: number): Match {
  return match.over ? match : { ...match, over: { reason: 'abandoned', winner: null, at: now } };
}

export function resultFor(over: MatchOver, side: Side): DuelResultKind | null {
  if (over.winner === null) return null;
  return over.winner === 'draw' ? 'draw' : over.winner === side ? 'win' : 'lose';
}
