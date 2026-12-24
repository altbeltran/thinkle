import { isGameId } from '@/games/registry';
import type { GameId, RecordMode } from '@/games/types';
import { WARDROBE, SLOTS, PLAIN_LOOK, type Outfit } from '@/student/wardrobe';
import { ACHIEVEMENTS } from '@/progression/achievements';
import { ARCHIVE_LIMIT, pack, unpack } from '@/progression/archive';
import { MAX_WORKOUTS, cleanWorkout, type MyWorkout } from '@/progression/myWorkouts';
import { HISTORY_LIMIT, emptyProfile, emptyStats, type HistoryEntry, type Profile } from '@/progression/profile';
import { RIVALS } from '@/duel/rules';
import { ALL_LEVELS, CHAPTERS } from '@/story/chapters';
import { readVillage, type Village } from '@/world/village';

/**
 * A backup is a small text file the player keeps wherever they like. It holds progress only.
 * Whether someone owns Plus is never written to it or read from it: the store decides that.
 *
 * Files can be old, damaged or edited by hand, so every value is checked on the way in and
 * anything that doesn't make sense is dropped.
 */
export interface BackupData {
  progress: Profile;
  story: { stars: Record<string, number>; seenIntro: Record<string, boolean> };
  duel: { wins: Record<string, number>; losses: Record<string, number>; draws: Record<string, number> };
  outfit: Outfit;
  workouts: MyWorkout[];
  rounds: HistoryEntry[];
  /** Missing in backups made before the village existed. */
  village?: Village;
}

const FORMAT = 'thinkle-backup';
const VERSION = 1;

export function writeBackup(data: BackupData, now: Date): string {
  const { rounds, ...rest } = data;
  return JSON.stringify({
    format: FORMAT,
    version: VERSION,
    savedAt: now.toISOString(),
    ...rest,
    rounds: rounds.map(pack),
  });
}

export type BackupRead =
  | { ok: true; data: BackupData; savedAt: string | null }
  /** not-backup = some other file, too-new = saved by a later version of Thinkle. */
  | { ok: false; reason: 'not-backup' | 'too-new' };

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A whole number from 0 to `max`; anything else becomes 0. */
function count(v: unknown, max = 1e9): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(0, Math.floor(v)), max) : 0;
}

/** Keeps only the known keys, with a count for each. */
function counts(v: unknown, known: readonly string[], max?: number): Record<string, number> {
  const from = obj(v);
  return Object.fromEntries(known.filter((k) => count(from[k], max) > 0).map((k) => [k, count(from[k], max)]));
}

function readProgress(v: unknown, rounds: HistoryEntry[]): Profile {
  const p = obj(v);
  const stats: Profile['stats'] = {};
  for (const [id, value] of Object.entries(obj(p.stats))) {
    if (!isGameId(id)) continue;
    const s = obj(value);
    const best = obj(s.bestScore);
    const bestOf = (m: RecordMode) => count(best[m]);
    stats[id as GameId] = {
      ...emptyStats(),
      plays: count(s.plays),
      totalCorrect: Math.min(count(s.totalCorrect), count(s.totalAttempts)),
      totalAttempts: count(s.totalAttempts),
      bestScore: { timed30: bestOf('timed30'), timed60: bestOf('timed60'), rush: bestOf('rush') },
      bestStreak: count(s.bestStreak),
      bestReactionMs: count(s.bestReactionMs) || undefined,
      longestSequence: count(s.longestSequence) || undefined,
      lastPlayedAt: count(s.lastPlayedAt, 1e14) || undefined,
    };
  }
  const streak = obj(p.streak);
  const daily = obj(p.daily);
  const day = (x: unknown) => (typeof x === 'string' && DAY.test(x) ? x : null);
  const xpDays = obj(p.dailyXp);
  return {
    ...emptyProfile(),
    xp: count(p.xp),
    totalGames: count(p.totalGames),
    practiceGames: count(p.practiceGames),
    workoutsCompleted: count(p.workoutsCompleted),
    challengesCompleted: count(p.challengesCompleted),
    stats,
    history: rounds.slice(0, HISTORY_LIMIT),
    unlocked: counts(
      p.unlocked,
      ACHIEVEMENTS.map((a) => a.id),
      1e14,
    ),
    streak: {
      current: count(streak.current),
      longest: count(streak.longest),
      lastPlayedKey: day(streak.lastPlayedKey),
    },
    daily: {
      dateKey: day(daily.dateKey) ?? '',
      workoutDone: list(daily.workoutDone).filter((g): g is GameId => typeof g === 'string' && isGameId(g)),
      workoutBonusClaimed: daily.workoutBonusClaimed === true,
      challengeDone: daily.challengeDone === true,
    },
    dailyXp: counts(
      xpDays,
      Object.keys(xpDays).filter((k) => DAY.test(k)),
    ),
  };
}

export function readBackup(text: string): BackupRead {
  let file: Raw;
  try {
    file = obj(JSON.parse(text));
  } catch {
    return { ok: false, reason: 'not-backup' };
  }
  if (file.format !== FORMAT || typeof file.version !== 'number') return { ok: false, reason: 'not-backup' };
  if (file.version > VERSION) return { ok: false, reason: 'too-new' };

  const rounds = list(file.rounds)
    .map(unpack)
    .filter((e) => e !== null)
    .slice(0, ARCHIVE_LIMIT);
  const story = obj(file.story);
  const seen = obj(story.seenIntro);
  const duel = obj(file.duel);
  const rivalIds = RIVALS.map((r) => r.id);
  const outfit = obj(file.outfit);
  const workouts = list(file.workouts).flatMap((w) => {
    const { id, name, steps } = obj(w);
    if (typeof id !== 'string' || typeof name !== 'string') return [];
    return cleanWorkout({ id, name, steps: list(steps).map((s) => obj(s)) as unknown as MyWorkout['steps'] }) ?? [];
  });

  return {
    ok: true,
    savedAt: typeof file.savedAt === 'string' && !Number.isNaN(Date.parse(file.savedAt)) ? file.savedAt : null,
    data: {
      progress: readProgress(file.progress, rounds),
      story: {
        stars: counts(
          story.stars,
          ALL_LEVELS.map((l) => l.id),
          3,
        ),
        seenIntro: Object.fromEntries(CHAPTERS.filter((c) => seen[c.id] === true).map((c) => [c.id, true])),
      },
      duel: {
        wins: counts(duel.wins, rivalIds),
        losses: counts(duel.losses, rivalIds),
        draws: counts(duel.draws, rivalIds),
      },
      outfit: Object.fromEntries(
        SLOTS.map((s) => [s, WARDROBE[s].some((l) => l.id === outfit[s]) ? outfit[s] : PLAIN_LOOK[s]]),
      ) as unknown as Outfit,
      workouts: workouts.slice(0, MAX_WORKOUTS),
      rounds,
      ...(file.village && typeof file.village === 'object' ? { village: readVillage(file.village) } : {}),
    },
  };
}
