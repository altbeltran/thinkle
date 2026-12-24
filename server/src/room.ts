import { randomInt, randomUUID } from 'node:crypto';

import type { Difficulty } from '@/games/types';
import type { Outfit } from '@/student/wardrobe';
import {
  LATE_ANSWER_MS,
  abandon,
  answerMatch,
  createMatch,
  endsAt,
  forfeit,
  resultFor,
  timeUp,
  type Match,
} from '@/match/match';
import type { NameParts } from '@/match/names';
import {
  sideView,
  type MatchResult,
  type MmrChange,
  type PlayerView,
  type RoomPhase,
  type RoomView,
  type ServerEvents,
} from '@/match/protocol';
import { publicRound, type FriendGameId } from '@/match/questions';
import { otherSide, powerFor, type Side } from '@/match/tug';
import type { Config } from './config';
import type { Rating } from './ratings';

/** A person in a room. The room never sees sockets, only a way to send to someone. */
export interface Player {
  name: NameParts;
  outfit: Outfit;
  rating: Rating;
  online: boolean;
  send: <E extends keyof ServerEvents>(event: E, ...args: Parameters<ServerEvents[E]>) => void;
}

/** Decides what a match does to MMR. */
export interface Referee {
  /** What `me` would gain by beating `other` now, or null if it wouldn't count. */
  winWorth: (me: Player, other: Player) => number | null;
  /** Updates both players and tells them. */
  settle: (a: Player, b: Player, winner: Side | 'draw') => Record<Side, MmrChange>;
}

interface Seat {
  player: Player;
  ready: boolean;
  /** When a player who dropped out of a running match loses it. */
  awayUntil: number | null;
  awayTimer?: NodeJS.Timeout;
  /** An answer that came in impossibly early, waiting until it could be real. */
  heldTimer?: NodeJS.Timeout;
  result: MatchResult | null;
}

const SIDES: Side[] = ['a', 'b'];

/** Two seats, one match at a time, and all of its timers. */
export class Room {
  private seats: Record<Side, Seat | null>;
  private phase: RoomPhase = 'lobby';
  private match: Match | null = null;
  private matchId = '';
  private timers = new Set<NodeJS.Timeout>();
  private idleTimer?: NodeJS.Timeout;
  private closed = false;

  constructor(
    /** Null for a quick match, which starts by itself and can't be joined. */
    readonly code: string | null,
    private readonly game: FriendGameId,
    private readonly difficulty: Difficulty,
    [host, guest]: [host: Player, guest?: Player],
    private readonly config: Config,
    private readonly referee: Referee,
    private readonly onClose: (room: Room) => void,
  ) {
    this.seats = { a: newSeat(host), b: guest ? newSeat(guest) : null };
    this.touch();
    this.sendRoom();
    if (code === null) {
      this.later(config.meetMs, () => {
        if (this.players.every((p) => p.online)) this.countDown();
        else this.close();
      });
    }
  }

  get players(): Player[] {
    return SIDES.flatMap((s) => this.seats[s]?.player ?? []);
  }

  join(player: Player): boolean {
    const side = SIDES.find((s) => !this.seats[s]);
    if (!side) return false;
    this.seats[side] = newSeat(player);
    // A new friend starts fresh, whatever was played here before.
    this.phase = 'lobby';
    for (const s of SIDES) {
      const seat = this.seats[s];
      if (seat) Object.assign(seat, { ready: false, result: null });
    }
    this.touch();
    this.sendRoom();
    return true;
  }

  setReady(player: Player, ready: boolean) {
    const side = this.sideOf(player);
    // A quick match starts by itself, so there `ready` only ever asks for a rematch.
    if (!side || !(this.phase === 'result' || (this.phase === 'lobby' && this.code !== null))) return;
    this.seats[side]!.ready = ready;
    this.touch();
    if (SIDES.every((s) => this.seats[s]?.ready && this.seats[s]!.player.online)) this.countDown();
    else this.sendRoom();
  }

  answer(player: Player, index: number, optionId: string) {
    const side = this.sideOf(player);
    if (!side || !this.match || this.phase !== 'playing') return;
    const seat = this.seats[side]!;
    if (seat.heldTimer) return;
    const now = Date.now();
    const outcome = answerMatch(this.match, side, index, optionId, now);
    if (outcome.kind === 'ignored') return;
    if (outcome.kind === 'early') {
      seat.heldTimer = setTimeout(() => {
        seat.heldTimer = undefined;
        this.answer(player, index, optionId);
      }, outcome.waitMs);
      return;
    }
    const match = (this.match = outcome.match);
    const { verdict } = outcome;
    const other = otherSide(side);
    const mine = sideView(match.tug.sides[side]);
    player.send('verdict', {
      ...verdict,
      power: powerFor(match.tug, side),
      you: mine,
      ahead: publicRound(this.game, match.questions(verdict.index + 2)),
    });
    this.seats[other]?.player.send('friend', {
      correct: verdict.correct,
      hit: verdict.hit,
      power: powerFor(match.tug, other),
      friend: mine,
    });
    if (match.over) this.finish();
  }

  /** The connection dropped, but the player may be back. */
  disconnected(player: Player) {
    const side = this.sideOf(player);
    if (!side) return;
    const seat = this.seats[side]!;
    if (this.phase === 'countdown' || this.phase === 'playing') {
      seat.awayUntil = Date.now() + this.config.graceMs;
      seat.awayTimer = setTimeout(() => this.gaveUp(side), this.config.graceMs);
    } else {
      seat.ready = false;
    }
    this.sendRoom();
  }

  reconnected(player: Player) {
    const side = this.sideOf(player);
    if (!side) return;
    const seat = this.seats[side]!;
    clearTimeout(seat.awayTimer);
    seat.awayUntil = null;
    this.sendRoom();
    // During the countdown the questions go out to everyone a little later.
    if (this.phase === 'playing') this.sendMatch(side);
  }

  leave(player: Player) {
    const side = this.sideOf(player);
    if (!side) return;
    if (this.match && this.phase === 'playing') {
      this.match = forfeit(this.match, side, Date.now());
      this.finish(side);
    } else if (this.phase === 'countdown') {
      this.clearTimers();
      this.phase = 'lobby';
      this.match = null;
    }
    if (this.seats[side]) clearSeat(this.seats[side]!);
    this.seats[side] = null;
    player.send('closed');
    for (const s of SIDES) if (this.seats[s]) this.seats[s]!.ready = false;
    // Nobody can take the empty seat in a quick match that never began. Closing frees the other player to look again.
    const pointless = this.code === null && this.phase === 'lobby';
    if (!pointless && this.players.some((p) => p.online)) this.sendRoom();
    else this.close();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.clearTimers();
    clearTimeout(this.idleTimer);
    for (const s of SIDES) if (this.seats[s]) clearSeat(this.seats[s]!);
    for (const p of this.players) p.send('closed');
    this.onClose(this);
  }

  private sideOf(player: Player): Side | undefined {
    return SIDES.find((s) => this.seats[s]?.player === player);
  }

  private countDown() {
    this.phase = 'countdown';
    this.matchId = randomUUID();
    const { countdownMs, questionsLeadMs, matchMs } = this.config;
    this.match = createMatch({
      game: this.game,
      difficulty: this.difficulty,
      seed: randomInt(2 ** 32),
      startsAt: Date.now() + countdownMs,
      durationMs: matchMs,
    });
    for (const s of SIDES) Object.assign(this.seats[s]!, { ready: false, result: null });
    this.sendRoom();
    this.later(countdownMs - questionsLeadMs, () => {
      this.phase = 'playing';
      this.sendRoom();
      for (const s of SIDES) this.sendMatch(s);
    });
    this.later(countdownMs + matchMs + LATE_ANSWER_MS, () => {
      if (!this.match) return;
      this.match = timeUp(this.match, endsAt(this.match));
      this.finish();
    });
  }

  private gaveUp(side: Side) {
    if (!this.match || this.match.over) return;
    if (this.seats[otherSide(side)]?.player.online) {
      this.match = forfeit(this.match, side, Date.now());
      this.finish();
    } else {
      this.match = abandon(this.match, Date.now());
      this.close();
    }
  }

  /** Ends the match and tells whoever is still here. `leaver` has already gone. */
  private finish(leaver?: Side) {
    const match = this.match;
    if (!match?.over || this.phase === 'result') return;
    this.clearTimers();
    this.phase = 'result';
    const { a, b } = this.seats;
    if (!a || !b || match.over.winner === null) return;
    const mmr = this.referee.settle(a.player, b.player, match.over.winner);
    for (const side of SIDES) {
      const seat = this.seats[side];
      const friend = side === 'a' ? b : a;
      if (!seat || side === leaver) continue;
      clearSeat(seat);
      seat.result = {
        id: this.matchId,
        reason: match.over.reason,
        result: resultFor(match.over, side)!,
        power: powerFor(match.tug, side),
        you: sideView(match.tug.sides[side]),
        friend: sideView(match.tug.sides[otherSide(side)]),
        friendName: friend.player.name,
        friendOutfit: friend.player.outfit,
        mmr: mmr[side],
        durationMs: Math.max(0, match.over.at - match.setup.startsAt),
      };
    }
    if (leaver) {
      clearSeat(this.seats[leaver]!);
      this.seats[leaver] = null;
    }
    this.match = null;
    this.touch();
    this.sendRoom();
  }

  private sendRoom() {
    for (const side of SIDES) this.seats[side]?.player.send('room', this.viewFor(side));
  }

  private viewFor(side: Side): RoomView {
    const friend = this.seats[otherSide(side)];
    const you = this.seats[side]!;
    return {
      code: this.code,
      game: this.game,
      difficulty: this.difficulty,
      phase: this.phase,
      you: playerView(you),
      friend: friend && playerView(friend),
      winWorth: friend && this.referee.winWorth(you.player, friend.player),
      result: you.result,
    };
  }

  private sendMatch(side: Side) {
    const match = this.match;
    if (!match) return;
    const next = match.next[side];
    this.seats[side]?.player.send('match', {
      id: this.matchId,
      startsInMs: match.setup.startsAt - Date.now(),
      durationMs: match.setup.durationMs,
      next,
      questions: [next, next + 1].map((i) => publicRound(this.game, match.questions(i))),
      power: powerFor(match.tug, side),
      you: sideView(match.tug.sides[side]),
      friend: sideView(match.tug.sides[otherSide(side)]),
    });
  }

  /** Somebody did something: start the idle clock again. */
  private touch() {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (this.phase === 'countdown' || this.phase === 'playing') this.touch();
      else this.close();
    }, this.config.roomIdleMs);
  }

  private later(ms: number, run: () => void) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      run();
    }, ms);
    this.timers.add(id);
  }

  private clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
  }
}

function newSeat(player: Player): Seat {
  return { player, ready: false, awayUntil: null, result: null };
}

function clearSeat(seat: Seat) {
  clearTimeout(seat.awayTimer);
  clearTimeout(seat.heldTimer);
  seat.awayUntil = null;
  seat.heldTimer = undefined;
}

function playerView({ player, ready, awayUntil }: Seat): PlayerView {
  return {
    name: player.name,
    outfit: player.outfit,
    mmr: player.rating.mmr,
    ready,
    awayMs: player.online ? null : awayUntil === null ? 0 : Math.max(0, awayUntil - Date.now()),
  };
}
