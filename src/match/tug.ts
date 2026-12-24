import {
  DUEL_MAX_POWER,
  DUEL_START_POWER,
  PLAYER_MAX_HIT,
  RIVAL_MAX_HIT,
  duelResult,
  push,
  type DuelResultKind,
} from '@/duel/rules';
import { applyAnswer, comboMultiplier, initialSession, type AnswerInput, type SessionState } from '@/games/scoring';

/**
 * The tug-of-war two sides share, whether the other side is a bot on this phone or a
 * friend on theirs. Plain data in, plain data out: the duel screen and the match server
 * both run exactly this.
 */
export type Side = 'a' | 'b';

export interface Tug {
  /** From side a's view: 0 = b has won, DUEL_MAX_POWER = a has won. */
  power: number;
  sides: Record<Side, SessionState>;
  /** The hardest hit a streak can build up to. Bots hit a little softer than people. */
  maxHit: Record<Side, number>;
}

export function otherSide(side: Side): Side {
  return side === 'a' ? 'b' : 'a';
}

function newTug(maxHit: Record<Side, number>): Tug {
  return { power: DUEL_START_POWER, sides: { a: initialSession(), b: initialSession() }, maxHit };
}

/** You (a) against a bot (b). */
export const botTug = () => newTug({ a: PLAYER_MAX_HIT, b: RIVAL_MAX_HIT });
/** Two people, on equal terms. */
export const friendTug = () => newTug({ a: PLAYER_MAX_HIT, b: PLAYER_MAX_HIT });

/** Power as `side` sees it: its own bar, 0…DUEL_MAX_POWER. */
export function powerFor(tug: Tug, side: Side): number {
  return side === 'a' ? tug.power : DUEL_MAX_POWER - tug.power;
}

/** The result as `side` sees it, or null while the match is still open. */
export function tugResult(tug: Tug, side: Side, timeUp: boolean): DuelResultKind | null {
  return duelResult(powerFor(tug, side), timeUp);
}

/** One answer from one side. A right answer pulls the rope; a miss only resets the streak. */
export function pull(tug: Tug, side: Side, input: AnswerInput): { tug: Tug; hit: number } {
  const session = applyAnswer(tug.sides[side], input);
  const hit = input.correct ? Math.min(comboMultiplier(session.streak), tug.maxHit[side]) : 0;
  return {
    tug: {
      ...tug,
      power: hit ? push(tug.power, side === 'a' ? hit : -hit) : tug.power,
      sides: { ...tug.sides, [side]: session },
    },
    hit,
  };
}
