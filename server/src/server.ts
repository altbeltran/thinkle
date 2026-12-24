import { randomBytes, randomInt } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { Server, type Socket } from 'socket.io';

import type { Difficulty } from '@/games/types';
import { wearable } from '@/student/wardrobe';
import { winGain } from '@/match/mmr';
import { isNameParts } from '@/match/names';
import {
  PROTOCOL,
  type Ack,
  type ClientEvents,
  type Hello,
  type HelloError,
  type ServerEvents,
} from '@/match/protocol';
import { FRIEND_GAMES, isFriendGame } from '@/match/questions';
import { makeRoomCode, parseRoomCode } from '@/match/roomCode';
import { DEFAULTS, type Config } from './config';
import { RateLimit } from './rateLimit';
import { Ratings } from './ratings';
import { Room, type Player, type Referee } from './room';

/** One phone. It outlives a lost connection only while it holds a seat in a room. */
interface Session extends Player {
  token: string;
  socket: AppSocket | null;
  room: Room | null;
  /** The level they want a quick match at, and since when, while they wait for one. */
  looking: { difficulty: Difficulty; since: number } | null;
}

type AppSocket = Socket<ClientEvents, ServerEvents, Record<string, never>, { session: Session; address: string }>;

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];
const isDifficulty = (d: unknown): d is Difficulty => DIFFICULTIES.includes(d as Difficulty);
/** How often to look again at who is waiting. */
const QUEUE_TICK_MS = 1000;
const secureRng = () => randomInt(2 ** 32) / 2 ** 32;

function readHello(auth: unknown): Hello | HelloError {
  if (typeof auth !== 'object' || auth === null) return 'bad';
  const { v, token, card, name, outfit } = auth as Record<string, unknown>;
  if (v !== PROTOCOL) return 'update';
  if (!isNameParts(name) || typeof outfit !== 'object' || outfit === null) return 'bad';
  // Unknown pieces fall back to the plain look. A look changes nothing in a match, so it isn't checked against Plus.
  return {
    v,
    name,
    outfit: wearable(outfit, true),
    token: typeof token === 'string' ? token : undefined,
    card: typeof card === 'string' ? card : undefined,
  };
}

export function createMatchServer(overrides: Partial<Config> = {}) {
  const config: Config = { ...DEFAULTS, ...overrides };
  const sessions = new Map<string, Session>();
  const rooms = new Set<Room>();
  const byCode = new Map<string, Room>();
  /** Everyone waiting for a quick match. */
  const waiting = new Set<Session>();
  let queueTimer: NodeJS.Timeout | undefined;
  const ratings = new Ratings(config.ratingSecret, config.maxSamePair);
  const perAddress = new Map<string, number>();
  const badCodes = new RateLimit(config.maxBadCodes, 60_000);

  const http = createServer((req, res) => {
    const ok = req.url === '/health';
    res.writeHead(ok ? 200 : 404, { 'content-type': 'text/plain' }).end(ok ? 'ok' : 'not found');
  });
  const io = new Server<ClientEvents, ServerEvents, Record<string, never>, { session: Session; address: string }>(
    http,
    {
      transports: ['websocket'],
      serveClient: false,
      // Notice a lost phone within about 10 seconds.
      pingInterval: 4000,
      pingTimeout: 6000,
      maxHttpBufferSize: 4096,
    },
  );

  const addressOf = (socket: AppSocket) => {
    const forwarded = config.trustProxy ? socket.handshake.headers['x-forwarded-for'] : undefined;
    // The last entry is the one our own proxy added; earlier ones can be made up by the visitor.
    return typeof forwarded === 'string' ? forwarded.split(',').at(-1)!.trim() : socket.handshake.address;
  };

  const forget = (session: Session) => {
    if (!session.socket && !session.room) sessions.delete(session.token);
  };

  const closeRoom = (room: Room) => {
    rooms.delete(room);
    if (room.code !== null) byCode.delete(room.code);
    for (const player of room.players as Session[]) {
      player.room = null;
      forget(player);
    }
  };

  const createRoom = (session: Session, setup: unknown): Ack => {
    const { game, difficulty } = (setup ?? {}) as Record<string, unknown>;
    if (!isFriendGame(game) || !isDifficulty(difficulty)) return { ok: false, error: 'bad' };
    if (rooms.size >= config.maxRooms) return { ok: false, error: 'busy' };
    leaveRoom(session);
    let code: string;
    do code = makeRoomCode(secureRng);
    while (byCode.has(code));
    const room = new Room(code, game, difficulty, [session], config, referee, closeRoom);
    rooms.add(room);
    byCode.set(code, room);
    session.room = room;
    return { ok: true };
  };

  const joinRoom = (session: Session, address: string, typed: unknown): Ack => {
    if (badCodes.isOver(address)) return { ok: false, error: 'slow' };
    const code = typeof typed === 'string' ? parseRoomCode(typed) : null;
    const room = code ? byCode.get(code) : undefined;
    if (!room) {
      badCodes.hit(address);
      return { ok: false, error: 'missing' };
    }
    if (room === session.room) return { ok: true };
    if (room.players.length > 1) return { ok: false, error: 'full' };
    leaveRoom(session);
    room.join(session);
    session.room = room;
    return { ok: true };
  };

  const findMatch = (session: Session, difficulty: unknown): Ack => {
    if (!isDifficulty(difficulty)) return { ok: false, error: 'bad' };
    if (rooms.size >= config.maxRooms) return { ok: false, error: 'busy' };
    leaveRoom(session);
    session.looking = { difficulty, since: Date.now() };
    waiting.add(session);
    pairUp(difficulty);
    return { ok: true };
  };

  /** How far apart in MMR two people may be. Grows while they wait, so that few players online still means a match. */
  const reach = ({ looking }: Session, now: number) => {
    const waited = now - looking!.since;
    return waited >= config.anyoneAfterMs ? Infinity : 100 + waited / 20;
  };

  /** Starts a match for every two neighbours in MMR who are close enough. */
  const pairUp = (difficulty: Difficulty) => {
    const now = Date.now();
    const queue = [...waiting]
      .filter((s) => s.looking!.difficulty === difficulty)
      .sort((a, b) => a.rating.mmr - b.rating.mmr);
    for (let i = 0; i + 1 < queue.length && rooms.size < config.maxRooms; i++) {
      const [a, b] = [queue[i], queue[i + 1]];
      if (b.rating.mmr - a.rating.mmr > Math.max(reach(a, now), reach(b, now))) continue;
      i++;
      stopLooking(a);
      stopLooking(b);
      // Any game, so that everyone at a level can meet everyone else there.
      const game = FRIEND_GAMES[randomInt(FRIEND_GAMES.length)];
      const room = new Room(null, game, difficulty, [a, b], config, referee, closeRoom);
      rooms.add(room);
      a.room = b.room = room;
    }
    if (waiting.size > 1) queueTimer ??= setInterval(() => DIFFICULTIES.forEach(pairUp), QUEUE_TICK_MS);
  };

  const stopLooking = (session: Session) => {
    session.looking = null;
    waiting.delete(session);
    if (waiting.size > 1) return;
    clearInterval(queueTimer);
    queueTimer = undefined;
  };

  const sendRating = (player: Player) => {
    const { mmr, played, wins } = player.rating;
    player.send('rating', { card: ratings.seal(player.rating), mmr, played, wins });
  };

  const referee: Referee = {
    winWorth: (me, other) =>
      ratings.counts(me.rating, other.rating) ? winGain(me.rating.mmr, other.rating.mmr) : null,
    settle: (a, b, winner) => {
      const before = { a: ratings.newest(a.rating), b: ratings.newest(b.rating) };
      const after = ratings.settle(before.a, before.b, winner);
      a.rating = after?.a ?? before.a;
      b.rating = after?.b ?? before.b;
      if (after) [a, b].forEach(sendRating);
      const change = (from: number, to: number) => ({ from, to, counted: after !== null });
      return { a: change(before.a.mmr, a.rating.mmr), b: change(before.b.mmr, b.rating.mmr) };
    },
  };

  /** Out of any room, and out of the queue. */
  const leaveRoom = (session: Session) => {
    stopLooking(session);
    const room = session.room;
    session.room = null;
    room?.leave(session);
  };

  io.use((socket: AppSocket, next) => {
    const address = addressOf(socket);
    const hello = readHello(socket.handshake.auth);
    if (typeof hello === 'string') return next(new Error(hello));
    if ((perAddress.get(address) ?? 0) >= config.maxPerAddress) return next(new Error('busy' satisfies HelloError));

    let session = hello.token ? sessions.get(hello.token) : undefined;
    if (!session) {
      const created: Session = {
        token: randomBytes(24).toString('base64url'),
        name: hello.name,
        outfit: hello.outfit,
        rating: ratings.open(hello.card),
        online: true,
        socket: null,
        room: null,
        looking: null,
        send: (event, ...args) => {
          created.socket?.emit(event, ...args);
        },
      };
      session = created;
    } else if (!session.room) {
      session.name = hello.name;
      session.outfit = hello.outfit;
    }
    socket.data = { session, address };
    next();
  });

  io.on('connection', (socket: AppSocket) => {
    const { session, address } = socket.data;
    perAddress.set(address, (perAddress.get(address) ?? 0) + 1);

    // The same phone on a new connection: the old one is dead, even if it hasn't noticed yet.
    const old = session.socket;
    session.socket = socket;
    session.online = true;
    sessions.set(session.token, session);
    old?.disconnect(true);

    socket.emit('token', session.token);
    sendRating(session);
    if (session.room) session.room.reconnected(session);
    else socket.emit('closed');

    // About 20 messages a second is far more than a person can cause.
    const messages = new RateLimit(100, 5000);
    socket.use((_event, next) => {
      messages.hit('all');
      if (messages.isOver('all')) socket.disconnect(true);
      else next();
    });

    /** One bad message or bug must never take the server, or anyone else's match, down with it. */
    const safely = <A extends unknown[]>(run: (...args: A) => void) => {
      return (...args: A) => {
        try {
          run(...args);
        } catch (error) {
          console.error('message failed:', error);
        }
      };
    };
    const reply = (ack: unknown, answer: Ack) => {
      if (typeof ack === 'function') ack(answer);
    };

    socket.on('create', safely((setup, ack) => reply(ack, createRoom(session, setup)))); // prettier-ignore
    socket.on('join', safely((code, ack) => reply(ack, joinRoom(session, address, code)))); // prettier-ignore
    socket.on('ready', safely((ready) => session.room?.setReady(session, ready === true))); // prettier-ignore
    socket.on('find', safely((difficulty, ack) => reply(ack, findMatch(session, difficulty)))); // prettier-ignore
    socket.on(
      'leave',
      safely(() => {
        const wasInRoom = session.room !== null;
        leaveRoom(session);
        if (!wasInRoom) socket.emit('closed'); // a room says so itself
      }),
    );
    socket.on(
      'answer',
      safely((index, optionId) => {
        if (Number.isInteger(index) && typeof optionId === 'string') session.room?.answer(session, index, optionId);
      }),
    );

    socket.on('disconnect', (reason) => {
      const left = (perAddress.get(address) ?? 1) - 1;
      if (left > 0) perAddress.set(address, left);
      else perAddress.delete(address);
      if (session.socket !== socket) return; // already replaced by a newer connection
      session.socket = null;
      session.online = false;
      stopLooking(session);
      // The app says goodbye only when the player goes out of the friend screen. A lost signal or a closed app doesn't.
      if (reason === 'client namespace disconnect') leaveRoom(session);
      else session.room?.disconnected(session);
      forget(session);
    });
  });

  return {
    listen: (port: number, host?: string) =>
      new Promise<number>((resolve, reject) => {
        http.once('error', reject);
        http.listen(port, host, () => resolve((http.address() as AddressInfo).port));
      }),
    close: async () => {
      clearInterval(queueTimer);
      for (const room of [...rooms]) room.close();
      await io.close();
    },
    /** Counts only, for tests and health checks. */
    stats: () => ({
      rooms: rooms.size,
      waiting: waiting.size,
      sessions: sessions.size,
      addresses: perAddress.size,
      ratings: ratings.size,
    }),
  };
}
