import { comboMultiplier } from '@/games/scoring';
import type { GameId } from '@/games/types';
import { ALL_LEVELS, CHAPTERS, type Chapter, type StoryLevel } from './chapters';

/** Stars earned per level id (0 = not cleared yet). */
export type StarMap = Record<string, number>;

/** Right answers hit the monster; combos hit harder (×2 combo = 2 hits, up to 3). */
export const MAX_HIT = 3;
export function hitFor(streak: number): number {
  return Math.min(comboMultiplier(streak), MAX_HIT);
}

/** Which game a (boss) level is on, based on the damage dealt so far. */
export function phaseIndex(level: Pick<StoryLevel, 'games' | 'hp'>, damage: number): number {
  const phases = level.games.length;
  if (phases <= 1) return 0;
  return Math.min(Math.floor((Math.max(0, damage) * phases) / level.hp), phases - 1);
}

export function phaseGame(level: Pick<StoryLevel, 'games' | 'hp'>, damage: number): GameId {
  return level.games[phaseIndex(level, damage)];
}

/** Stars for a level: win = 1★, with a quarter of the time left = 2★, half = 3★. */
export function starsFor(won: boolean, remainingMs: number, timeMs: number): number {
  if (!won) return 0;
  const left = timeMs > 0 ? remainingMs / timeMs : 0;
  if (left >= 0.5) return 3;
  if (left >= 0.25) return 2;
  return 1;
}

export function levelIndex(id: string): number {
  return ALL_LEVELS.findIndex((l) => l.id === id);
}

/** The first level is always open; every other level opens once the one before it is cleared. */
export function isUnlocked(id: string, stars: StarMap): boolean {
  const i = levelIndex(id);
  if (i < 0) return false;
  if (i === 0) return true;
  return (stars[ALL_LEVELS[i - 1].id] ?? 0) > 0;
}

export function isChapterUnlocked(chapter: Chapter, stars: StarMap): boolean {
  return isUnlocked(chapter.levels[0].id, stars);
}

export function nextLevelId(id: string): string | null {
  const i = levelIndex(id);
  return i >= 0 && i + 1 < ALL_LEVELS.length ? ALL_LEVELS[i + 1].id : null;
}

/** Where to continue: the first level not cleared yet (or the final boss once all are done). */
export function currentLevel(stars: StarMap): StoryLevel {
  return ALL_LEVELS.find((l) => !(stars[l.id] > 0)) ?? ALL_LEVELS[ALL_LEVELS.length - 1];
}

export function chapterStars(chapter: Chapter, stars: StarMap): { earned: number; max: number } {
  return {
    earned: chapter.levels.reduce((sum, l) => sum + (stars[l.id] ?? 0), 0),
    max: chapter.levels.length * 3,
  };
}

export function totalStars(stars: StarMap): { earned: number; max: number } {
  return {
    earned: ALL_LEVELS.reduce((sum, l) => sum + (stars[l.id] ?? 0), 0),
    max: ALL_LEVELS.length * 3,
  };
}

export function isStoryComplete(stars: StarMap): boolean {
  return ALL_LEVELS.every((l) => (stars[l.id] ?? 0) > 0);
}

export interface StoryOutcome {
  levelId: string;
  won: boolean;
  stars: number;
  previousStars: number;
  /** First time this level was beaten. */
  firstClear: boolean;
  /** More stars than ever before on this level. */
  improved: boolean;
  /** The level this win just opened, if any. */
  unlockedLevelId: string | null;
  /** A boss was beaten for the first time, opening a new land (or finishing the story). */
  chapterCleared: boolean;
  storyComplete: boolean;
  damage: number;
  hp: number;
  remainingMs: number;
  /** Real time played. Not the start time minus what's left: attacks and right answers move the clock. */
  elapsedMs: number;
}

/** Pure summary of a finished level, used by the store and the victory screen. */
export function storyOutcome(
  level: StoryLevel,
  previous: StarMap,
  { damage, remainingMs, elapsedMs }: { damage: number; remainingMs: number; elapsedMs: number },
): StoryOutcome {
  const won = damage >= level.hp;
  const stars = starsFor(won, remainingMs, level.timeMs);
  const previousStars = previous[level.id] ?? 0;
  const firstClear = won && previousStars === 0;
  const after: StarMap = { ...previous, [level.id]: Math.max(previousStars, stars) };
  const next = nextLevelId(level.id);
  return {
    levelId: level.id,
    won,
    stars,
    previousStars,
    firstClear,
    improved: stars > previousStars,
    unlockedLevelId: firstClear && next ? next : null,
    chapterCleared: firstClear && level.boss,
    storyComplete: firstClear && isStoryComplete(after),
    damage: Math.min(damage, level.hp),
    hp: level.hp,
    remainingMs,
    elapsedMs,
  };
}

export { CHAPTERS };
