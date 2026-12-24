import type { DuelResultKind } from '@/duel/rules';

/**
 * MMR (matchmaking rating) and the ranks it opens. Shared by the server, which decides every
 * change, and the app, which only shows them. Only matches between two people count, never bots.
 */

export type RankId = 'bronze' | 'silver' | 'gold' | 'crystal' | 'cosmic' | 'legend';

export interface Rank {
  id: RankId;
  name: string;
  /** The MMR that opens it. */
  from: number;
  /** The most a loss can cost here. Gentle at the start, even with a win's worth at the top. */
  maxLoss: number;
}

export const START_MMR = 1000;
/** Matches a day between the same two people that change MMR, so nobody climbs by trading wins with a friend. */
export const COUNTED_PER_PAIR = 5;

export const RANKS: readonly Rank[] = [
  { id: 'bronze', name: 'Bronze Brain', from: START_MMR, maxLoss: 10 },
  { id: 'silver', name: 'Silver Brain', from: 1100, maxLoss: 16 },
  { id: 'gold', name: 'Gold Brain', from: 1250, maxLoss: 24 },
  { id: 'crystal', name: 'Crystal Brain', from: 1450, maxLoss: 30 },
  { id: 'cosmic', name: 'Cosmic Brain', from: 1700, maxLoss: 30 },
  { id: 'legend', name: 'Legend Brain', from: 2000, maxLoss: 30 },
];

const MAX_GAIN = 30;
/** Every win moves you up, however much lower the other player is. */
export const MIN_GAIN = 5;

export function rankFor(mmr: number): Rank {
  return RANKS.filter((r) => mmr >= r.from).at(-1) ?? RANKS[0];
}

/** The rank to climb to, or null at the top. */
export function nextRank(mmr: number): Rank | null {
  return RANKS.find((r) => r.from > mmr) ?? null;
}

/** 0 to 1, from the start of this rank to the start of the next. */
export function rankProgress(mmr: number): number {
  const next = nextRank(mmr);
  const { from } = rankFor(mmr);
  return next ? Math.max(0, (mmr - from) / (next.from - from)) : 1;
}

/** How likely `mine` is to beat `theirs`, from 0 to 1: the usual Elo curve. */
function chance(mine: number, theirs: number): number {
  return 1 / (1 + 10 ** ((theirs - mine) / 400));
}

/** What beating this player is worth. More against someone stronger. */
export function winGain(mine: number, theirs: number): number {
  return Math.max(MIN_GAIN, Math.round(MAX_GAIN * (1 - chance(mine, theirs))));
}

/**
 * Your MMR after a match. A loss never takes you out of a rank you have reached,
 * and a draw never costs anything.
 */
export function mmrAfter(mine: number, theirs: number, result: DuelResultKind): number {
  if (result === 'win') return mine + winGain(mine, theirs);
  if (result === 'draw') return mine + Math.max(0, Math.round(MAX_GAIN * (0.5 - chance(mine, theirs))));
  const { from, maxLoss } = rankFor(mine);
  return Math.max(from, mine - Math.round(maxLoss * chance(mine, theirs)));
}
