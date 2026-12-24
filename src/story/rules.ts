import { comboMultiplier } from '@/games/scoring';
import type { GameId } from '@/games/types';
import {
  BONUS_CHAPTERS,
  BONUS_LEVELS,
  CHAPTERS,
  STORY_CHAPTERS,
  STORY_LEVELS,
  type Chapter,
  type StoryLevel,
} from './chapters';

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

/** The levels before and after this one: the main story and the bonus lands are two separate paths. */
function pathOf(id: string): StoryLevel[] {
  return BONUS_LEVELS.some((l) => l.id === id) ? BONUS_LEVELS : STORY_LEVELS;
}

/**
 * The first level of each path is always open; every other level opens once the one before it is cleared.
 * A level someone has already beaten stays open, even when an update adds new levels in front of it.
 */
export function isUnlocked(id: string, stars: StarMap): boolean {
  const path = pathOf(id);
  const i = path.findIndex((l) => l.id === id);
  if (i < 0) return false;
  if (i === 0 || (stars[id] ?? 0) > 0) return true;
  return (stars[path[i - 1].id] ?? 0) > 0;
}

export function isChapterUnlocked(chapter: Chapter, stars: StarMap): boolean {
  return isUnlocked(chapter.levels[0].id, stars);
}

export function nextLevelId(id: string): string | null {
  const path = pathOf(id);
  const i = path.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < path.length ? path[i + 1].id : null;
}

/** The land whose last level opens this one, if any. */
export function landBefore(chapter: Chapter): Chapter | null {
  const path = chapter.bonus ? BONUS_CHAPTERS : STORY_CHAPTERS;
  return path[path.indexOf(chapter) - 1] ?? null;
}

/** The level to suggest in an open land: the first unbeaten one, then the first without all its stars. */
export function nextInLand(chapter: Chapter, stars: StarMap): StoryLevel {
  const { levels } = chapter;
  return (
    levels.find((l) => !((stars[l.id] ?? 0) > 0)) ?? levels.find((l) => stars[l.id] < 3) ?? levels[levels.length - 1]
  );
}

export function chapterStars(chapter: Chapter, stars: StarMap): { earned: number; max: number } {
  return totalStars(stars, [chapter]);
}

export function totalStars(stars: StarMap, lands: Chapter[] = STORY_CHAPTERS): { earned: number; max: number } {
  const levels = lands.flatMap((c) => c.levels);
  return { earned: levels.reduce((sum, l) => sum + (stars[l.id] ?? 0), 0), max: levels.length * 3 };
}

/** The story ends when the Brain Fog is cleared. Bonus lands are extra. */
export function isStoryComplete(stars: StarMap): boolean {
  return STORY_LEVELS.some((l) => l.boss === 'final' && (stars[l.id] ?? 0) > 0);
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
  /** The last level of a land was beaten for the first time, winning its key or finishing the story. */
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
  const next = nextLevelId(level.id);
  return {
    levelId: level.id,
    won,
    stars,
    previousStars,
    firstClear,
    improved: stars > previousStars,
    unlockedLevelId: firstClear && next ? next : null,
    chapterCleared: firstClear && CHAPTERS.some((c) => c.levels[c.levels.length - 1].id === level.id),
    storyComplete: firstClear && level.boss === 'final',
    damage: Math.min(damage, level.hp),
    hp: level.hp,
    remainingMs,
    elapsedMs,
  };
}
