import { CHAPTERS, STORY_CHAPTERS, type Chapter, type StoryLevel } from './chapters';
import { isStoryComplete, type StarMap } from './rules';

/** The lands whose last level gives a castle key, in order. */
export const KEY_LANDS: Chapter[] = STORY_CHAPTERS.filter((c) => c.key);
/** Where the keys lead. */
export const CASTLE: Chapter = STORY_CHAPTERS[STORY_CHAPTERS.length - 1];

export const lastLevel = (land: Chapter): StoryLevel => land.levels[land.levels.length - 1];
const beaten = (level: StoryLevel, stars: StarMap) => (stars[level.id] ?? 0) > 0;

export function hasKey(land: Chapter, stars: StarMap): boolean {
  return !!land.key && beaten(lastLevel(land), stars);
}

export function keysWon(stars: StarMap): number {
  return KEY_LANDS.filter((c) => hasKey(c, stars)).length;
}

export interface StoryGoal {
  land: Chapter;
  /** Levels still to beat before the goal is reached. */
  left: number;
}

/** What the player is working towards right now: the next key, then the Brain Fog. Null once he's cleared. */
export function storyGoal(stars: StarMap): StoryGoal | null {
  if (isStoryComplete(stars)) return null;
  const land = KEY_LANDS.find((c) => !hasKey(c, stars)) ?? CASTLE;
  return { land, left: land.levels.filter((l) => !beaten(l, stars)).length };
}

/** Levels on one screen of the story map. */
const PAGE = 5;

export interface MapPage {
  id: string;
  land: Chapter;
  /** 1-based part of the land, and how many parts it has. */
  part: number;
  parts: number;
  levels: StoryLevel[];
}

/** The story map, one screen at a time: long lands are split in two. */
export const MAP_PAGES: MapPage[] = CHAPTERS.flatMap((land) => {
  const parts = Math.ceil(land.levels.length / PAGE);
  return Array.from({ length: parts }, (_, i) => ({
    id: `${land.id}-part-${i + 1}`,
    land,
    part: i + 1,
    parts,
    levels: land.levels.slice(i * PAGE, (i + 1) * PAGE),
  }));
});

/** The map screen that shows a level. */
export function pageOf(levelId: string): number {
  return Math.max(
    0,
    MAP_PAGES.findIndex((p) => p.levels.some((l) => l.id === levelId)),
  );
}
