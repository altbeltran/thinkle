import { AppState, Platform } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

import { answerPauseMs } from '@/games/pace';
import { comboMultiplier, finalizeSession } from '@/games/scoring';
import type { Difficulty } from '@/games/types';
import type { Outfit } from '@/student/wardrobe';
import {
  PROTOCOL,
  type Ack,
  type ClientEvents,
  type FriendMsg,
  type HelloError,
  type MatchResult,
  type MatchState,
  type RoomError,
  type RoomView,
  type ServerEvents,
  type SideView,
  type VerdictMsg,
} from '@/match/protocol';
import type { FriendGameId, PublicRound } from '@/match/questions';
import type { SessionOutcome } from '@/progression/profile';
import { useOnline } from '@/store/online';
import { useProgress } from '@/store/progress';
import { MATCH_URL } from './config';

/** On a slow connection, still show right or wrong for at least this long. */
const MIN_VERDICT_MS = 200;
/** Let the winning hit land before the result shows. */
const KNOCKOUT_MS = 900;
/** Say the server can't be reached after this many tries (it keeps trying). */
const TRIES_BEFORE_SAYING_SO = 3;

export type ConnectionError = HelloError | 'unreachable' | 'elsewhere';

/** The match on screen. Everything in it was decided by the server; this only keeps up. */
export interface Play {
  id: string;
  endsAt: number;
  durationMs: number;
  started: boolean;
  /** The question on screen. */
  index: number;
  questions: Record<number, PublicRound>;
  picked: string | null;
  pickedAt: number;
  /** The server's word on the current question, once it's in. */
  verdict: (VerdictMsg & { gained: number; comboUp: number | null }) | null;
  power: number;
  you: SideView;
  friend: SideView;
  /** The friend's last answer. `id` changes with each one. */
  friendMove: { id: number; correct: boolean; hit: number } | null;
}

export interface Search {
  difficulty: Difficulty;
  since: number;
  /** Someone was found, but had to go before the match began. */
  again: boolean;
}

interface FriendMatchStore {
  /** `lost`: was connected and is trying to come back. */
  status: 'off' | 'connecting' | 'online' | 'lost' | 'refused';
  error: ConnectionError | null;
  room: RoomView | null;
  play: Play | null;
  /** XP and badges from the match that just ended, if it was counted on this phone just now. */
  outcome: SessionOutcome | null;
  /** Looking for a quick match, and since when. */
  search: Search | null;
  /** The room closed without this player leaving it. */
  roomGone: boolean;
}

const IDLE: FriendMatchStore = {
  status: 'off',
  error: null,
  room: null,
  play: null,
  outcome: null,
  search: null,
  roomGone: false,
};

export const useFriendMatch = create<FriendMatchStore>()(() => IDLE);
const { getState: get, setState: set } = useFriendMatch;

let socket: Socket<ServerEvents, ClientEvents> | null = null;
let failedTries = 0;
/**
 * Set after leaving, until the server confirms: anything it says about the old room is stale.
 * Leaving also works without a connection. The server hears about it on the way back.
 */
let leaving = false;
/** Out of the queue only because the phone is in the background. */
let paused = false;
const timers = new Set<ReturnType<typeof setTimeout>>();

function later(ms: number, run: () => void) {
  const id = setTimeout(() => {
    timers.delete(id);
    run();
  }, ms);
  timers.add(id);
}
function clearTimers() {
  timers.forEach(clearTimeout);
  timers.clear();
}

AppState.addEventListener('change', (state) => {
  // Phones cut the connection in the background. Don't wait for the next retry to come back.
  // Don't match anyone with a phone in a pocket. (On the web this would fire for every hidden tab.)
  if (state === 'background' && Platform.OS !== 'web' && get().search) {
    paused = true;
    leaving = true;
    socket?.emit('leave');
  }
  if (state !== 'active') return;
  if (paused) {
    paused = false;
    if (socket?.connected) askAgain();
  }
  if (socket && !socket.connected && socket.active) socket.connect();
});

/** Opens the connection. Only ever called from the friend screen, after the player turned online play on. */
export function connect(outfit: Outfit) {
  if (socket || !MATCH_URL) return;
  failedTries = 0;
  leaving = false;
  paused = false;
  set({ ...IDLE, status: 'connecting' });
  socket = io(MATCH_URL, {
    transports: ['websocket'],
    forceNew: true,
    reconnectionDelay: 400,
    reconnectionDelayMax: 2000,
    timeout: 6000,
    // A function, so every reconnect sends the latest pass.
    auth: (send) => {
      const { name, token, rating } = useOnline.getState();
      send({ v: PROTOCOL, name, outfit, token: token ?? undefined, card: rating?.card });
    },
  });
  socket.on('connect', () => {
    failedTries = 0;
    set({ status: 'online', error: null });
    if (leaving) socket?.emit('leave');
    if (!paused) askAgain();
  });
  socket.on('connect_error', (e) => {
    if (!socket?.active) {
      // The server answered and said no. Trying again on our own won't change its mind.
      const known: HelloError[] = ['update', 'busy', 'bad'];
      set({ status: 'refused', error: known.find((k) => k === e.message) ?? 'unreachable' });
    } else if (++failedTries >= TRIES_BEFORE_SAYING_SO) set({ error: 'unreachable' });
  });
  socket.on('disconnect', (reason) => {
    if (reason === 'io client disconnect') return;
    if (reason === 'io server disconnect')
      set({ status: 'refused', error: 'elsewhere', play: null, room: null, search: null });
    else set({ status: 'lost' });
  });
  socket.on('token', (token) => useOnline.getState().setToken(token));
  socket.on('rating', (rating) => useOnline.getState().setRating(rating));
  socket.on('room', onRoom);
  socket.on('match', onMatch);
  socket.on('verdict', onVerdict);
  socket.on('friend', onFriend);
  socket.on('closed', () => {
    clearTimers();
    const { room, search } = get();
    const surprise = !leaving && room !== null;
    leaving = false;
    // A quick match that lost its other player before it began: look for someone else.
    const again = surprise && room.code === null && (room.phase === 'lobby' || room.phase === 'countdown');
    set({
      room: null,
      play: null,
      outcome: null,
      search: again ? { difficulty: room.difficulty, since: Date.now(), again: true } : search,
      roomGone: surprise && !again,
    });
    if (again) askAgain();
  });
}

/** Closes the connection. The server takes a deliberate goodbye like this one as leaving the room, too. */
export function disconnect() {
  socket?.disconnect();
  socket = null;
  clearTimers();
  set(IDLE);
}

export function reconnect(outfit: Outfit) {
  socket?.disconnect();
  socket = null;
  clearTimers();
  connect(outfit);
}

/** Null when it worked. */
type Reply = RoomError | 'offline' | null;

async function ask(send: (s: NonNullable<typeof socket>) => Promise<Ack>): Promise<Reply> {
  if (!socket?.connected) return 'offline';
  try {
    set({ roomGone: false });
    const ack = await send(socket);
    return ack.ok ? null : ack.error;
  } catch {
    return 'offline';
  }
}

export const createRoom = (game: FriendGameId, difficulty: Difficulty) =>
  ask((s) => s.timeout(5000).emitWithAck('create', { game, difficulty }));
export const joinRoom = (code: string) => ask((s) => s.timeout(5000).emitWithAck('join', code));

/** Quick match: looks for anyone at this level until someone turns up or `leaveRoom` is called. */
export async function findMatch(difficulty: Difficulty): Promise<Reply> {
  if (!socket?.connected) return 'offline';
  set({ room: null, outcome: null, search: { difficulty, since: Date.now(), again: false } });
  const error = await ask((s) => s.timeout(5000).emitWithAck('find', difficulty));
  if (error) set({ search: null });
  return error;
}

/** Joins the queue again without the player asking: after a lost connection, or a player who left. */
function askAgain() {
  const { search } = get();
  if (search) ask((s) => s.timeout(5000).emitWithAck('find', search.difficulty));
}

export function setReady(ready: boolean) {
  if (socket?.connected) socket.emit('ready', ready);
}

/** Out of the room, or out of the queue. */
export function leaveRoom() {
  leaving = socket !== null;
  if (socket?.connected) socket.emit('leave');
  clearTimers();
  set({ room: null, play: null, outcome: null, search: null, roomGone: false });
}

/** The player tapped an answer. The server says whether it's right. */
export function pickAnswer(optionId: string) {
  const { play } = get();
  if (!play?.started || play.picked !== null || !socket?.connected || Date.now() >= play.endsAt) return;
  set({ play: { ...play, picked: optionId, pickedAt: Date.now() } });
  socket.emit('answer', play.index, optionId);
}

function onRoom(room: RoomView) {
  if (leaving) return;
  const { play } = get();
  set({ room, search: null, ...(room.phase === 'countdown' ? { outcome: null } : {}) });
  if (room.phase !== 'result' || !room.result) return;
  countMatch(room.result, room);
  if (!play) return;
  clearTimers();
  if (room.result.reason === 'knockout') later(KNOCKOUT_MS, () => set({ play: null }));
  else set({ play: null });
}

/** Adds a finished match to this phone's own progress, once. */
function countMatch(result: MatchResult, room: RoomView) {
  const { lastMatchId, setLastMatch } = useOnline.getState();
  if (result.id === lastMatchId) return;
  setLastMatch(result.id);
  if (result.you.attempts === 0) return;
  const session = finalizeSession(
    { ...result.you, reactionTimes: [], longestSequence: 0, bonusTimeMs: 0 },
    {
      gameId: room.game,
      mode: 'duel',
      difficulty: room.difficulty,
      durationMs: result.durationMs,
      finishedAt: Date.now(),
    },
  );
  set({ outcome: useProgress.getState().recordSession(session) });
}

function onMatch(state: MatchState) {
  if (leaving) return;
  clearTimers();
  const now = Date.now();
  set({
    play: {
      id: state.id,
      endsAt: now + state.startsInMs + state.durationMs,
      durationMs: state.durationMs,
      started: state.startsInMs <= 0,
      index: state.next,
      questions: Object.fromEntries(state.questions.map((q, i) => [state.next + i, q])),
      picked: null,
      pickedAt: 0,
      verdict: null,
      power: state.power,
      you: state.you,
      friend: state.friend,
      friendMove: null,
    },
  });
  if (state.startsInMs > 0) {
    later(state.startsInMs, () => set((s) => (s.play ? { play: { ...s.play, started: true } } : s)));
  }
}

function onVerdict(msg: VerdictMsg) {
  const { play, room } = get();
  if (!play || !room || msg.index !== play.index) return;
  const now = Date.now();
  const before = comboMultiplier(play.you.streak);
  const after = comboMultiplier(msg.you.streak);
  set({
    play: {
      ...play,
      picked: msg.picked,
      verdict: { ...msg, gained: msg.you.score - play.you.score, comboUp: after > before ? after : null },
      power: msg.power,
      you: msg.you,
      questions: { ...play.questions, [msg.index + 2]: msg.ahead },
    },
  });
  // The wait for the server happens inside the usual pause, so distance costs little or no time.
  const nextAt = Math.max(play.pickedAt + answerPauseMs(room.game, msg.correct), now + MIN_VERDICT_MS);
  later(nextAt - now, () =>
    set((s) => {
      if (!s.play || s.play.index !== msg.index) return s;
      const { [msg.index]: _done, ...questions } = s.play.questions;
      return { play: { ...s.play, index: msg.index + 1, picked: null, verdict: null, questions } };
    }),
  );
}

function onFriend(msg: FriendMsg) {
  set(({ play }) =>
    play
      ? {
          play: {
            ...play,
            power: msg.power,
            friend: msg.friend,
            friendMove: { id: (play.friendMove?.id ?? 0) + 1, correct: msg.correct, hit: msg.hit },
          },
        }
      : {},
  );
}
