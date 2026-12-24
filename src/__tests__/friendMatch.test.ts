import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { PLAIN_LOOK } from '@/student/wardrobe';
import type { MatchResult, RoomView, VerdictMsg } from '@/match/protocol';
import { matchQuestions, publicRound, revealFor } from '@/match/questions';
import { connect, disconnect, findMatch, joinRoom, leaveRoom, pickAnswer, useFriendMatch } from '@/online/friendMatch';
import { useOnline } from '@/store/online';
import { useProgress } from '@/store/progress';

/** Stands in for the connection: records what the app sends, and lets a test speak as the server. */
const mockSocket = {
  connected: true,
  active: true,
  handlers: {} as Record<string, (arg?: unknown) => void>,
  sent: [] as unknown[][],
  on: (event: string, run: (arg?: unknown) => void) => {
    mockSocket.handlers[event] = run;
  },
  emit: (...args: unknown[]) => mockSocket.sent.push(args),
  timeout: () => ({
    emitWithAck: async (...args: unknown[]) => {
      mockSocket.sent.push(args);
      return args[0] === 'find' ? { ok: true } : { ok: false, error: 'missing' };
    },
  }),
  connect: () => {},
  disconnect: () => {},
};
jest.mock('socket.io-client', () => ({ io: () => mockSocket }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: async () => {},
  getItem: async () => null,
  removeItem: async () => {},
}));
jest.mock('@/online/config', () => ({ MATCH_URL: 'http://test' }));

const server = (event: string, arg?: unknown) => mockSocket.handlers[event](arg);
const state = () => useFriendMatch.getState();
const questions = matchQuestions('math-rush', 'easy', 1);
const q = (i: number) => publicRound('math-rush', questions(i));
const side = (correct = 0, streak = 0) => ({
  score: correct * 10,
  correct,
  attempts: correct,
  streak,
  bestStreak: streak,
});
const me = { name: [0, 0] as [number, number], outfit: PLAIN_LOOK, mmr: 1000, ready: false, awayMs: null };

const room = (over: Partial<RoomView> = {}): RoomView => ({
  code: 'MANGO-428',
  game: 'math-rush',
  difficulty: 'easy',
  phase: 'playing',
  you: me,
  friend: me,
  winWorth: 15,
  result: null,
  ...over,
});
const result = (over: Partial<MatchResult> = {}): MatchResult => ({
  id: 'm1',
  reason: 'time',
  result: 'win',
  power: 15,
  you: side(5, 5),
  friend: side(2, 1),
  friendName: [1, 1],
  friendOutfit: PLAIN_LOOK,
  mmr: { from: 1000, to: 1015, counted: true },
  durationMs: 75_000,
  ...over,
});
const verdict = (index: number): VerdictMsg => ({
  index,
  picked: questions(index).correctId,
  correct: true,
  hit: 1,
  reveal: revealFor('math-rush', questions(index)),
  power: 13,
  you: side(index + 1, index + 1),
  ahead: q(index + 2),
});
const startMatch = (over = {}) => {
  server('room', room());
  server('match', {
    id: 'm1',
    startsInMs: 0,
    durationMs: 75_000,
    next: 0,
    questions: [q(0), q(1)],
    power: 12,
    you: side(),
    friend: side(),
    ...over,
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  mockSocket.connected = true;
  mockSocket.sent = [];
  useProgress.getState().resetProgress();
  useOnline.getState().turnOff();
  useOnline.getState().turnOn();
  connect(PLAIN_LOOK);
  server('connect');
});
afterEach(() => {
  disconnect();
  jest.useRealTimers();
});

it('sends one answer, waits for the server’s word, then shows the next question', () => {
  startMatch();
  pickAnswer('12');
  pickAnswer('13');
  expect(mockSocket.sent).toEqual([['answer', 0, '12']]);
  expect(state().play).toMatchObject({ index: 0, picked: '12', verdict: null });
  jest.advanceTimersByTime(300);
  expect(state().play!.index).toBe(0);

  server('verdict', verdict(0));
  expect(state().play).toMatchObject({ index: 0, power: 13, verdict: { correct: true, gained: 10 } });
  // The 300 ms spent waiting comes out of the usual 450 ms pause.
  jest.advanceTimersByTime(199);
  expect(state().play!.index).toBe(0);
  jest.advanceTimersByTime(1);
  expect(state().play).toMatchObject({ index: 1, picked: null, verdict: null });
  expect(state().play!.questions[2]).toEqual(q(2));
});

it('picks the match up where the server says after a lost connection', () => {
  startMatch();
  pickAnswer('12');
  server('disconnect', 'transport close');
  expect(state().status).toBe('lost');
  mockSocket.connected = false;
  pickAnswer('13');
  expect(mockSocket.sent).toHaveLength(1);
  mockSocket.connected = true;
  server('connect');
  startMatch({ next: 3, questions: [q(3), q(4)], power: 9, startsInMs: -20_000 });
  expect(state().play).toMatchObject({ index: 3, picked: null, power: 9, started: true });
  expect(state().play!.endsAt - Date.now()).toBe(55_000);
  // A verdict for something already behind us changes nothing.
  server('verdict', verdict(0));
  expect(state().play!.index).toBe(3);
});

it('takes no answers before the start or after the end', () => {
  startMatch({ startsInMs: 500 });
  pickAnswer('12');
  jest.advanceTimersByTime(500);
  expect(state().play!.started).toBe(true);
  jest.advanceTimersByTime(75_000);
  pickAnswer('12');
  expect(mockSocket.sent).toHaveLength(0);
});

it('counts a finished match once, even if the server repeats it', () => {
  startMatch();
  server('room', room({ phase: 'result', result: result() }));
  const { xp, totalGames } = useProgress.getState();
  expect(xp).toBeGreaterThan(0);
  expect(totalGames).toBe(1);
  expect(state().outcome?.xpEarned).toBe(xp);
  server('room', room({ phase: 'result', result: result() }));
  expect(useProgress.getState().xp).toBe(xp);
});

it('lets the last hit land before showing a knockout', () => {
  startMatch();
  server('room', room({ phase: 'result', result: result({ reason: 'knockout' }) }));
  expect(state().play).not.toBeNull();
  jest.advanceTimersByTime(900);
  expect(state().play).toBeNull();
});

it('ignores late news about a room it has left', () => {
  startMatch();
  leaveRoom();
  server('room', room({ phase: 'result', result: result({ result: 'lose' }) }));
  expect(state().room).toBeNull();
  expect(useProgress.getState().totalGames).toBe(0);
  server('closed');
  expect(state().roomGone).toBe(false);
  server('room', room({ phase: 'lobby' }));
  expect(state().room?.phase).toBe('lobby');
});

it('can leave without a connection, and tells the server on the way back', () => {
  startMatch();
  mockSocket.connected = false;
  server('disconnect', 'transport close');
  leaveRoom();
  expect(state()).toMatchObject({ room: null, play: null });
  mockSocket.connected = true;
  server('connect');
  expect(mockSocket.sent).toEqual([['leave']]);
  // The server still had the place, and says so before it hears about the leaving.
  startMatch();
  expect(state().room).toBeNull();
  server('closed');
  server('room', room({ phase: 'lobby' }));
  expect(state().room?.phase).toBe('lobby');
});

describe('quick match', () => {
  const met = (over: Partial<RoomView> = {}) => room({ code: null, phase: 'lobby', difficulty: 'hard', ...over });

  it('looks until someone turns up', async () => {
    expect(await findMatch('hard')).toBeNull();
    expect(state().search).toMatchObject({ difficulty: 'hard', again: false });
    server('room', met());
    expect(state()).toMatchObject({ search: null, room: { code: null } });
  });

  it('keeps looking after a lost connection, and when the other player goes before the start', async () => {
    await findMatch('hard');
    server('disconnect', 'transport close');
    server('connect');
    server('closed'); // the server greets everyone without a room like this
    expect(state().search).not.toBeNull();
    server('room', met({ phase: 'countdown' }));
    server('closed');
    expect(state()).toMatchObject({ room: null, roomGone: false, search: { difficulty: 'hard', again: true } });
    expect(mockSocket.sent).toEqual(Array(3).fill(['find', 'hard']));
  });

  it('does not start a match that was found just as the player stopped looking', async () => {
    await findMatch('hard');
    leaveRoom();
    server('room', met());
    expect(state()).toMatchObject({ search: null, room: null });
    server('closed');
    expect(state()).toMatchObject({ search: null, room: null, roomGone: false });
    // Looking again straight away works.
    await findMatch('easy');
    server('room', met());
    expect(state().room).not.toBeNull();
  });

  it('can look for someone new from the result', async () => {
    startMatch();
    server('room', met({ phase: 'result', result: result() }));
    await findMatch('hard');
    server('closed');
    expect(state()).toMatchObject({ room: null, roomGone: false, search: { again: false } });
  });
});

it('says so when a room closes by itself, or a code is wrong', async () => {
  server('room', room({ phase: 'lobby' }));
  server('closed');
  expect(state()).toMatchObject({ room: null, roomGone: true });
  expect(await joinRoom('MANGO-111')).toBe('missing');
  mockSocket.connected = false;
  expect(await joinRoom('MANGO-111')).toBe('offline');
});

it('explains a refusal, and only calls the server unreachable after a few tries', () => {
  server('connect_error', new Error('timeout'));
  expect(state().error).toBeNull();
  server('connect_error', new Error('timeout'));
  server('connect_error', new Error('timeout'));
  expect(state().error).toBe('unreachable');
  mockSocket.active = false;
  server('connect_error', new Error('update'));
  expect(state()).toMatchObject({ status: 'refused', error: 'update' });
  mockSocket.active = true;
});

it('forgets the name and pass when online play is turned off', () => {
  useOnline.getState().setToken('abc');
  useOnline.getState().turnOff();
  expect(useOnline.getState()).toMatchObject({ name: null, token: null, lastMatchId: null });
});

it('keeps the MMR card the server sends, also when online play is turned off', () => {
  const rating = { card: 'sealed', mmr: 1015, played: 1, wins: 1 };
  server('rating', rating);
  expect(useOnline.getState().rating).toEqual(rating);
  useOnline.getState().turnOff();
  expect(useOnline.getState().rating).toEqual(rating);
});
