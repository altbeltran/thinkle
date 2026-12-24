import type { DuelResultKind } from '@/duel/rules';
import type { SessionState } from '@/games/scoring';
import type { Difficulty } from '@/games/types';
import type { Outfit } from '@/student/wardrobe';
import type { MatchEnd, Verdict } from './match';
import type { NameParts } from './names';
import type { FriendGameId, PublicRound } from './questions';

/** Everything the app and the match server say to each other. Raise the number when it changes shape. */
export const PROTOCOL = 4;

/** Sent once, when connecting. */
export interface Hello {
  v: number;
  /** A one-off pass the server handed out earlier, to get back into a room after losing the connection. */
  token?: string;
  /** Your MMR, sealed by the server. Without one you start at the beginning. */
  card?: string;
  name: NameParts;
  outfit: Outfit;
}

export type HelloError = 'update' | 'busy' | 'bad';
export type RoomError = 'missing' | 'full' | 'busy' | 'slow' | 'bad';
export type Ack = { ok: true } | { ok: false; error: RoomError };

export type SideView = Pick<SessionState, 'score' | 'correct' | 'attempts' | 'streak' | 'bestStreak'>;

export interface PlayerView {
  name: NameParts;
  outfit: Outfit;
  mmr: number;
  ready: boolean;
  /** Null while connected; otherwise how long they still have to come back to a running match, in ms. */
  awayMs: number | null;
}

/** Your MMR, and the sealed card that proves it. Keep the card and send it next time. */
export interface RatingMsg {
  card: string;
  mmr: number;
  played: number;
  wins: number;
}

export interface MmrChange {
  from: number;
  to: number;
  /** False when these two have already played enough counted matches today. */
  counted: boolean;
}

export interface MatchResult {
  id: string;
  reason: MatchEnd;
  result: DuelResultKind;
  /** Your power at the end. */
  power: number;
  you: SideView;
  friend: SideView;
  friendName: NameParts;
  friendOutfit: Outfit;
  mmr: MmrChange;
  durationMs: number;
}

export type RoomPhase = 'lobby' | 'countdown' | 'playing' | 'result';

/** The whole room as one player sees it. Sent whenever anything in it changes. */
export interface RoomView {
  /** Null in a quick match: there's nobody to invite, and nobody else can join. */
  code: string | null;
  game: FriendGameId;
  difficulty: Difficulty;
  phase: RoomPhase;
  you: PlayerView;
  friend: PlayerView | null;
  /** The MMR you'd gain by winning the next match here. Null when it would be just for fun, or nobody is here yet. */
  winWorth: number | null;
  result: MatchResult | null;
}

/** The match so far. Sent just before the start, and again to anyone who reconnects. */
export interface MatchState {
  id: string;
  /** Negative once the match is running. */
  startsInMs: number;
  durationMs: number;
  /** The question you are on; `questions` starts there. */
  next: number;
  questions: PublicRound[];
  power: number;
  you: SideView;
  friend: SideView;
}

/** The server's answer to your answer. */
export interface VerdictMsg extends Verdict {
  power: number;
  you: SideView;
  /** The question two ahead, so the one after this is already on the phone. */
  ahead: PublicRound;
}

export interface FriendMsg {
  correct: boolean;
  hit: number;
  power: number;
  friend: SideView;
}

export interface ServerEvents {
  /** Your pass for reconnecting. */
  token: (token: string) => void;
  /** On connecting, and whenever your MMR changes. */
  rating: (msg: RatingMsg) => void;
  room: (room: RoomView) => void;
  match: (state: MatchState) => void;
  verdict: (msg: VerdictMsg) => void;
  friend: (msg: FriendMsg) => void;
  /** You are not in a room: you left, it expired, or a quick match lost its other player before it began. */
  closed: () => void;
}

export interface ClientEvents {
  create: (setup: { game: FriendGameId; difficulty: Difficulty }, ack: (a: Ack) => void) => void;
  join: (code: string, ack: (a: Ack) => void) => void;
  /** Quick match: play someone close in MMR at the same level. A `room` follows once there is one. */
  find: (difficulty: Difficulty, ack: (a: Ack) => void) => void;
  /** In the lobby: ready to play. After a match: ready for a rematch. */
  ready: (ready: boolean) => void;
  answer: (index: number, optionId: string) => void;
  /** Leaves the room, or stops looking for one. Always answered with `closed`. */
  leave: () => void;
}

export function sideView({ score, correct, attempts, streak, bestStreak }: SessionState): SideView {
  return { score, correct, attempts, streak, bestStreak };
}
