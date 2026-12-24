import { io, type Socket } from 'socket.io-client';

import type { Difficulty } from '@/games/types';
import { PLAIN_LOOK } from '@/student/wardrobe';
import {
  PROTOCOL,
  type Ack,
  type ClientEvents,
  type MatchState,
  type RatingMsg,
  type RoomView,
  type ServerEvents,
  type VerdictMsg,
} from '@/match/protocol';
import type { FriendGameId, PublicRound } from '@/match/questions';

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function until<T>(read: () => T | null | undefined | false, what: string, ms = 4000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > end) throw new Error(`Timed out waiting for ${what}`);
    await sleep(5);
  }
}

/** A pretend phone. Keeps everything the server told it, exactly as received. */
export class Phone {
  socket: Socket<ServerEvents, ClientEvents>;
  token?: string;
  rating: RatingMsg | null = null;
  room: RoomView | null = null;
  match: MatchState | null = null;
  verdicts: VerdictMsg[] = [];
  questions = new Map<number, PublicRound>();
  received: { event: string; args: unknown[] }[] = [];

  constructor(
    private readonly port: number,
    auth: Record<string, unknown> = {},
  ) {
    this.socket = this.open(auth);
  }

  private open(auth: Record<string, unknown>) {
    const socket: Socket<ServerEvents, ClientEvents> = io(`http://127.0.0.1:${this.port}`, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
      auth: { v: PROTOCOL, name: [0, 0], outfit: PLAIN_LOOK, ...auth },
    });
    socket.onAny((event, ...args) => this.received.push({ event, args }));
    socket.on('token', (t) => (this.token = t));
    socket.on('rating', (r) => (this.rating = r));
    socket.on('room', (r) => (this.room = r));
    socket.on('closed', () => (this.room = null));
    socket.on('match', (m) => {
      this.match = m;
      m.questions.forEach((q, i) => this.questions.set(m.next + i, q));
    });
    socket.on('verdict', (v) => {
      this.verdicts.push(v);
      this.questions.set(v.index + 2, v.ahead);
    });
    return socket;
  }

  connected() {
    return until(() => this.token && this.rating, 'a connection');
  }
  create(game: FriendGameId = 'math-rush') {
    return this.socket.emitWithAck('create', { game, difficulty: 'easy' }) as Promise<Ack>;
  }
  find(difficulty: Difficulty = 'easy') {
    return this.socket.emitWithAck('find', difficulty) as Promise<Ack>;
  }
  join(code: string) {
    return this.socket.emitWithAck('join', code) as Promise<Ack>;
  }
  /** Goes silent without a goodbye, as when the signal drops or the app is closed. */
  lose() {
    this.socket.io.engine.close();
  }
  /** Loses the connection, then comes back with the same pass. */
  async drop(awayMs: number) {
    this.lose();
    await sleep(awayMs);
    this.match = null;
    this.socket = this.open({ token: this.token });
  }
  /** Says goodbye, as when the player goes back out of the friend screen. */
  close() {
    this.socket.disconnect();
  }
}

/** Works a Sum Sprint question out from what the phone was sent, the way a person would. */
export function solveSum(q: PublicRound): string {
  const { line, tiles, target } = q.prompt as { line: string; tiles?: number[]; target?: number };
  const right = q.options.find(({ id }) => {
    if (tiles) {
      const [a, b] = id.split('-').map(Number);
      return tiles[a] + tiles[b] === target;
    }
    const [sum, total] = line.replace('□', id).split(' = ');
    return leftToRight(sum) === Number(total);
  });
  return right!.id;
}

function leftToRight(sum: string): number {
  const t = sum.split(' ');
  let total = Number(t[0]);
  for (let i = 1; i < t.length; i += 2) {
    const n = Number(t[i + 1]);
    total = t[i] === '+' ? total + n : t[i] === '−' ? total - n : t[i] === '×' ? total * n : total / n;
  }
  return total;
}

export const wrongOption = (q: PublicRound, right: string) => q.options.find((o) => o.id !== right)!.id;

export async function pair(port: number, game: FriendGameId = 'math-rush', cards: (string | undefined)[] = []) {
  const a = new Phone(port, { card: cards[0] });
  const b = new Phone(port, { name: [1, 1], card: cards[1] });
  await Promise.all([a.connected(), b.connected()]);
  await a.create(game);
  const code = await until(() => a.room?.code, 'the room');
  await b.join(code);
  await until(() => a.room?.friend && b.room, 'both in the room');
  return { a, b, code };
}

export async function startMatch(a: Phone, b: Phone) {
  a.socket.emit('ready', true);
  b.socket.emit('ready', true);
  await until(() => a.match && b.match, 'the match to start');
  await sleep(Math.max(0, a.match!.startsInMs));
}
