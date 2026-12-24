import { comboMultiplier } from '@/games/scoring';
import type { Difficulty, GameId, Rng } from '@/games/types';
import type { MonsterId } from '@/monsters/catalog';

/**
 * Duel: a brain race against a rival bot. Both sides answer the same kind of
 * puzzle at the same time and share one tug-of-war of power:
 *
 *   - your right answers drain the rival's bar and fill yours,
 *   - the rival's right answers fill its bar and drain yours.
 *
 * Empty the rival's bar to win. When time runs out, whoever has more power wins.
 * The rival's skill sets the puzzle difficulty, so there is nothing to choose.
 */

/** Power each side starts with; emptying the other side's bar takes this many net hits. */
export const DUEL_START_POWER = 12;
export const DUEL_MAX_POWER = DUEL_START_POWER * 2;
export const DUEL_TIME_MS = 75_000;
/** Combo hits: you can hit up to ×3; rivals up to ×2, so streaks always favor the player a little. */
export const PLAYER_MAX_HIT = 3;
export const RIVAL_MAX_HIT = 2;

export interface Rival {
  id: string;
  /** Monster art from the story (the freed, friendly version). */
  monsterId: MonsterId;
  name: string;
  title: string;
  difficulty: Difficulty;
  /** Thinking time per answer in a Sum Sprint-paced game, in ms. */
  thinkMs: [number, number];
  accuracy: number;
  hello: string;
  /** What the rival says after you beat it / after it wins / on a draw. */
  onLose: string;
  onWin: string;
  onDraw: string;
}

export const RIVALS: Rival[] = [
  {
    id: 'smudge',
    monsterId: 'smudge',
    name: 'Smudge',
    title: 'Rookie',
    difficulty: 'easy',
    thinkMs: [2600, 3800],
    accuracy: 0.65,
    hello: 'My first duel! Go easy on me… or don’t!',
    onLose: 'Wow, you’re quick! Good game!',
    onWin: 'I won?! Hooray! Rematch?',
    onDraw: 'A tie! We’re equally brainy!',
  },
  {
    id: 'splash',
    monsterId: 'splash',
    name: 'Splish',
    title: 'Speedy',
    difficulty: 'medium',
    thinkMs: [2000, 3000],
    accuracy: 0.75,
    hello: 'Splish splash, I answer fast!',
    onLose: 'You out-splashed me! Nice!',
    onWin: 'Too speedy for you this time!',
    onDraw: 'Neck and neck! Splashy!',
  },
  {
    id: 'echo',
    monsterId: 'echo',
    name: 'Echo',
    title: 'Sharp',
    difficulty: 'hard',
    thinkMs: [1600, 2400],
    accuracy: 0.82,
    hello: 'I never forget, and I rarely miss. Squeak!',
    onLose: 'Squeak! I’ll remember that one!',
    onWin: 'Echo wins… wins… wins!',
    onDraw: 'Even… even… even!',
  },
  {
    id: 'jumble',
    monsterId: 'jumble',
    name: 'Count Jumble',
    title: 'Champion',
    difficulty: 'hard',
    thinkMs: [1250, 1950],
    accuracy: 0.9,
    hello: 'So, you wish to duel the Champion? Very well!',
    onLose: 'Magnificent! You are the new Champion!',
    onWin: 'The Count stays Champion! Come back stronger!',
    onDraw: 'A draw with the Champion? Impressive!',
  },
];

/** Two marks out of five for the rival screen, worked out from how fast and how often it's right. */
export function rivalSkill({ thinkMs: [lo, hi], accuracy }: Rival): { speed: number; brains: number } {
  const marks = (share: number) => Math.min(5, Math.max(1, Math.round(2 + share * 3)));
  return { speed: marks((3200 - (lo + hi) / 2) / 1600), brains: marks((accuracy - 0.65) / 0.25) };
}

/** How long each game takes to answer, relative to Sum Sprint, so rivals keep a fair pace in every game. */
export const GAME_PACE: Record<GameId, number> = {
  'color-match': 0.8,
  stroop: 0.9,
  'math-rush': 1,
  'color-math': 1.4,
  'number-memory': 3,
  'pattern-logic': 1.7,
  'reaction-rush': 2.4,
};

export function getRival(id: string): Rival | undefined {
  return RIVALS.find((r) => r.id === id);
}

/** The first rival is always open; each next one opens after beating the one before. */
export function isRivalUnlocked(id: string, wins: Record<string, number>): boolean {
  const i = RIVALS.findIndex((r) => r.id === id);
  if (i < 0) return false;
  return i === 0 || (wins[RIVALS[i - 1].id] ?? 0) > 0;
}

export function nextRival(id: string): Rival | null {
  const i = RIVALS.findIndex((r) => r.id === id);
  return i >= 0 && i + 1 < RIVALS.length ? RIVALS[i + 1] : null;
}

/** How long the rival "thinks" before its next answer. */
export function rivalDelayMs(rival: Rival, game: GameId, rng: Rng): number {
  const [lo, hi] = rival.thinkMs;
  return Math.round((lo + (hi - lo) * rng()) * GAME_PACE[game]);
}

export function rivalAnswers(rival: Rival, rng: Rng): boolean {
  return rng() < rival.accuracy;
}

export function playerHit(streak: number): number {
  return Math.min(comboMultiplier(streak), PLAYER_MAX_HIT);
}

export function rivalHit(streak: number): number {
  return Math.min(comboMultiplier(streak), RIVAL_MAX_HIT);
}

/**
 * The tug-of-war, from the player's side: 0 = rival's bar is full (you lost),
 * DUEL_MAX_POWER = your bar is full (you won). Starts in the middle.
 */
export function push(power: number, delta: number): number {
  return Math.max(0, Math.min(DUEL_MAX_POWER, power + delta));
}

export type DuelResultKind = 'win' | 'lose' | 'draw';

/** The duel is over when either bar is empty, or time is up. */
export function duelResult(power: number, timeUp: boolean): DuelResultKind | null {
  if (power >= DUEL_MAX_POWER) return 'win';
  if (power <= 0) return 'lose';
  if (!timeUp) return null;
  if (power > DUEL_START_POWER) return 'win';
  if (power < DUEL_START_POWER) return 'lose';
  return 'draw';
}

export interface DuelOutcome {
  rivalId: string;
  game: GameId;
  result: DuelResultKind;
  /** Final power, player side (0…DUEL_MAX_POWER). */
  power: number;
  playerCorrect: number;
  rivalCorrect: number;
  rivalAttempts: number;
  /** A knockout: a bar was emptied before time ran out. */
  knockout: boolean;
  /** The next rival this win just unlocked. */
  unlockedRivalId: string | null;
}
