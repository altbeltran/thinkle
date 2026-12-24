import { getGame, isGameId, type Skill } from '@/games/registry';
import { createRng, hashString, pick } from '@/games/rng';
import type { GameId, SessionResult } from '@/games/types';
import type { Amounts } from './resources';

/**
 * Quests are small goals from Mo. Three wait at a time. They never run out of time: a finished one
 * stays until it is collected, and its place gets a new one the next day. One you don't like can be swapped.
 */
export const QUEST_SLOTS = 3;
/** The castle level that brings the quest board, so the very first goal stays the castle. */
export const QUESTS_FROM_CASTLE = 2;
/** Right answers a round needs before it counts as played. */
const REAL_ROUND = 3;

export interface QuestDef {
  id: string;
  title: string;
  target: number;
  reward: Amounts;
  /** add = rounds add up, best = the best single round, different = how many different games. */
  how: 'add' | 'best' | 'different';
  /** What a round is worth towards it. */
  count: (r: SessionResult) => number;
  /** Where its Play button leads. */
  go: GameId | 'story' | 'battle' | 'any';
}

const real = (r: SessionResult) => r.correct >= REAL_ROUND;
const rightIn = (skill: Skill) => (r: SessionResult) => (getGame(r.gameId)?.skill === skill ? r.correct : 0);
const rightAt = (game: GameId) => (r: SessionResult) => (r.gameId === game ? r.correct : 0);

export const QUESTS: readonly QuestDef[] = [
  {
    id: 'play-5',
    title: 'Play 5 rounds of anything',
    target: 5,
    reward: { gold: 20, wood: 20 },
    how: 'add',
    count: (r) => (real(r) ? 1 : 0),
    go: 'any',
  },
  {
    id: 'different-3',
    title: 'Play 3 different games',
    target: 3,
    reward: { gold: 10, wood: 10, stone: 10, crystal: 10 },
    how: 'different',
    count: (r) => (real(r) ? 1 : 0),
    go: 'any',
  },
  {
    id: 'math-25',
    title: 'Get 25 sums right',
    target: 25,
    reward: { gold: 30 },
    how: 'add',
    count: rightIn('Math'),
    go: 'math-rush',
  },
  {
    id: 'rainbow-12',
    title: 'Get 12 right in Rainbow Math',
    target: 12,
    reward: { gold: 30 },
    how: 'add',
    count: rightAt('color-math'),
    go: 'color-math',
  },
  {
    id: 'vault-6',
    title: 'Remember 6 numbers in Digit Vault',
    target: 6,
    reward: { wood: 30 },
    how: 'add',
    count: rightAt('number-memory'),
    go: 'number-memory',
  },
  {
    id: 'stars-8',
    title: 'Find 8 star skies in Star Snap',
    target: 8,
    reward: { wood: 30 },
    how: 'add',
    count: rightAt('reaction-rush'),
    go: 'reaction-rush',
  },
  {
    id: 'logic-10',
    title: 'Solve 10 patterns in Pattern Path',
    target: 10,
    reward: { stone: 30 },
    how: 'add',
    count: rightAt('pattern-logic'),
    go: 'pattern-logic',
  },
  {
    id: 'focus-20',
    title: 'Get 20 right in Ink Trick',
    target: 20,
    reward: { stone: 30 },
    how: 'add',
    count: rightAt('stroop'),
    go: 'stroop',
  },
  {
    id: 'colors-25',
    title: 'Get 25 right in Hue Hunt',
    target: 25,
    reward: { crystal: 30 },
    how: 'add',
    count: rightAt('color-match'),
    go: 'color-match',
  },
  {
    id: 'streak-8',
    title: 'Get 8 in a row in one round',
    target: 8,
    reward: { gold: 15, crystal: 15 },
    how: 'best',
    count: (r) => r.bestStreak,
    go: 'any',
  },
  {
    id: 'careful-1',
    title: 'Finish a round with no mistakes',
    target: 1,
    reward: { stone: 15, crystal: 15 },
    how: 'best',
    count: (r) => (r.correct >= 5 && r.correct === r.attempts ? 1 : 0),
    go: 'any',
  },
  {
    id: 'story-2',
    title: 'Battle 2 monsters in the story',
    target: 2,
    reward: { wood: 15, stone: 15 },
    how: 'add',
    count: (r) => (r.mode === 'story' && real(r) ? 1 : 0),
    go: 'story',
  },
  {
    id: 'duel-1',
    title: 'Race a rival in a duel',
    target: 1,
    reward: { gold: 15, stone: 15 },
    how: 'add',
    count: (r) => (r.mode === 'duel' && real(r) ? 1 : 0),
    go: 'battle',
  },
];

export interface Quest {
  id: string;
  have: number;
  /** The games played so far, for a quest about different games. */
  games?: GameId[];
}
export interface QuestBoard {
  /** The last day new quests were given out. */
  day: string;
  /** An empty place waits for a new quest tomorrow. */
  slots: (Quest | null)[];
}

export const emptyBoard = (): QuestBoard => ({ day: '', slots: Array(QUEST_SLOTS).fill(null) });
export const getQuest = (id: string) => QUESTS.find((q) => q.id === id);
export const isDone = (q: Quest) => q.have >= getQuest(q.id)!.target;
export const doneCount = (board: QuestBoard) => board.slots.filter((q) => q && isDone(q)).length;

/** What a quest gives, without the amounts. */
const gives = (def: QuestDef) => Object.keys(def.reward).join();

/**
 * A quest that earns something else than the ones on the board, so there is never a choice of only math.
 * The same day always gives the same ones.
 */
function draw(board: QuestBoard, seed: string, not?: string): Quest {
  const taken = board.slots.flatMap((q) => (q && q.id !== not ? [gives(getQuest(q.id)!)] : []));
  const free = QUESTS.filter((q) => !taken.includes(gives(q)) && q.id !== not);
  return { id: pick(createRng(hashString(`quest:${seed}`)), free).id, have: 0 };
}

/** Fills the empty places once a day. Quests that are still waiting stay as they are. */
export function dealQuests(board: QuestBoard, today: string): QuestBoard {
  if (board.day === today) return board;
  const next: QuestBoard = { day: today, slots: [...board.slots] };
  next.slots.forEach((q, i) => {
    if (!q) next.slots[i] = draw(next, `${today}:${i}`);
  });
  return next;
}

/** Counts a finished round towards every waiting quest, and says how many it finished. */
export function trackQuests(board: QuestBoard, result: SessionResult): { board: QuestBoard; finished: number } {
  let finished = 0;
  const slots = board.slots.map((q) => {
    if (!q || isDone(q)) return q;
    const def = getQuest(q.id)!;
    const n = Math.max(0, def.count(result));
    if (n === 0) return q;
    const next: Quest = { ...q };
    if (def.how === 'add') next.have = q.have + n;
    if (def.how === 'best') next.have = Math.max(q.have, n);
    if (def.how === 'different') {
      next.games = [...new Set([...(q.games ?? []), result.gameId])];
      next.have = next.games.length;
    }
    next.have = Math.min(next.have, def.target);
    if (isDone(next)) finished++;
    return next;
  });
  return { board: { ...board, slots }, finished };
}

/** Takes a finished quest off the board and gives its reward. Null when it isn't finished. */
export function collectQuest(board: QuestBoard, slot: number): { board: QuestBoard; reward: Amounts } | null {
  const quest = board.slots[slot];
  if (!quest || !isDone(quest)) return null;
  return {
    board: { ...board, slots: board.slots.map((q, i) => (i === slot ? null : q)) },
    reward: getQuest(quest.id)!.reward,
  };
}

/** Another quest in the same place. A finished one can't be swapped away by accident. */
export function swapQuest(board: QuestBoard, slot: number): QuestBoard | null {
  const quest = board.slots[slot];
  if (!quest || isDone(quest)) return null;
  const other = draw(board, `${board.day}:${slot}:${quest.id}`, quest.id);
  return { ...board, slots: board.slots.map((q, i) => (i === slot ? other : q)) };
}

/** A safe board from a save or a backup file. */
export function readBoard(from: unknown): QuestBoard {
  const b = from && typeof from === 'object' ? (from as { day?: unknown; slots?: unknown }) : {};
  const raw = Array.isArray(b.slots) ? b.slots : [];
  const seen = new Set<string>();
  const slots = Array.from({ length: QUEST_SLOTS }, (_, i): Quest | null => {
    const q = raw[i] && typeof raw[i] === 'object' ? (raw[i] as Partial<Quest>) : null;
    const def = typeof q?.id === 'string' ? getQuest(q.id) : undefined;
    if (!q || !def || seen.has(def.id)) return null;
    seen.add(def.id);
    const games = [
      ...new Set((Array.isArray(q.games) ? q.games : []).filter((g) => typeof g === 'string' && isGameId(g))),
    ];
    const have = def.how === 'different' ? games.length : typeof q.have === 'number' ? Math.floor(q.have) : 0;
    return {
      id: def.id,
      have: Number.isFinite(have) ? Math.min(Math.max(0, have), def.target) : 0,
      ...(def.how === 'different' ? { games } : {}),
    };
  });
  return { day: typeof b.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.day) ? b.day : '', slots };
}
