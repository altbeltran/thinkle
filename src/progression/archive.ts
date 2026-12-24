import { GAMES } from '@/games/registry';
import type { Difficulty, GameId, GameMode } from '@/games/types';
import { dateKey, daysBetween, shiftDateKey } from './daily';
import type { HistoryEntry } from './profile';

/**
 * The long game history behind "Full history". It's kept for everyone, on the device
 * only, so a player who gets Plus later finds their past rounds already there.
 */
export const ARCHIVE_LIMIT = 2000;

const MODES: readonly GameMode[] = ['timed30', 'timed60', 'rush', 'practice', 'story', 'duel'];
const DIFFS: readonly Difficulty[] = ['easy', 'medium', 'hard'];
const IDS = GAMES.map((g) => g.id);

/** One round as a short list of numbers, so 2,000 of them stay small: [time, game, mode, difficulty, score, accuracy, xp] */
export type PackedEntry = [number, GameId, number, number, number, number, number];

export function pack(e: HistoryEntry): PackedEntry {
  return [e.finishedAt, e.gameId, MODES.indexOf(e.mode), DIFFS.indexOf(e.difficulty), e.score, e.accuracy, e.xp];
}

/** Null for anything that isn't a real round (a damaged save or an edited backup file). */
export function unpack(p: unknown): HistoryEntry | null {
  if (!Array.isArray(p) || p.length !== 7) return null;
  const [finishedAt, gameId, mode, difficulty, score, accuracy, xp] = p as PackedEntry;
  if (![finishedAt, score, accuracy, xp].every((n) => Number.isFinite(n) && n >= 0)) return null;
  if (!IDS.includes(gameId) || !MODES[mode] || !DIFFS[difficulty]) return null;
  return { finishedAt, gameId, mode: MODES[mode], difficulty: DIFFS[difficulty], score, accuracy, xp };
}

/** Newest first. */
export function addToArchive(list: readonly HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  return [entry, ...list].slice(0, ARCHIVE_LIMIT);
}

/** Starts the archive from the shorter history older versions kept. */
export function seedArchive(list: readonly HistoryEntry[], recent: readonly HistoryEntry[]): HistoryEntry[] {
  return list.length > 0 ? [...list] : recent.slice(0, ARCHIVE_LIMIT);
}

export interface WeekPoint {
  /** First day of the seven. */
  startKey: string;
  rounds: number;
  /** Average share of right answers, or null in a week with no rounds. */
  accuracy: number | null;
}

/** The last `weeks` seven-day blocks ending today, oldest first. */
export function weeklyTrend(list: readonly HistoryEntry[], todayKey: string, weeks: number): WeekPoint[] {
  const sums = Array.from({ length: weeks }, () => ({ rounds: 0, accuracy: 0 }));
  for (const e of list) {
    const ago = daysBetween(dateKey(new Date(e.finishedAt)), todayKey);
    const block = weeks - 1 - Math.floor(ago / 7);
    if (ago < 0 || block < 0) continue;
    sums[block].rounds += 1;
    sums[block].accuracy += e.accuracy;
  }
  return sums.map((s, i) => ({
    startKey: shiftDateKey(todayKey, -7 * (weeks - i) + 1),
    rounds: s.rounds,
    accuracy: s.rounds > 0 ? Math.round(s.accuracy / s.rounds) : null,
  }));
}
