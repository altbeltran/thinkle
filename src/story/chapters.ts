import type { MarketPuzzle } from '@/games/logic/market';
import type { Difficulty, GameId } from '@/games/types';
import type { MonsterId } from '@/monsters/catalog';
import type { Hue } from '@/theme/tokens';
import { BONUS_LANDS } from './bonusLands';
import { STORY_LANDS } from './storyLands';

/**
 * Story mode: "Clear the Brain Fog".
 *
 * A sleepy gray fog called the Brain Fog has drifted over the Thinkle Kingdom.
 * It turns friendly creatures grumpy and scrambles everyone's thoughts.
 *
 * The goal: win the four castle keys, open Brain Fog Castle and clear the Brain
 * Fog, the only final boss. Each of the first four lands has a key, guarded by
 * a mini-boss at its very end. Bolt and Swoop, the Brain Fog's two helpers, get
 * in the way halfway through. Beating a monster doesn't hurt it: it clears the
 * Fog, and the creature becomes a friend again.
 *
 * Difficulty is set by the level, never chosen, so the challenge rises steadily.
 */

export interface StoryLine {
  /** voice = the Brain Fog, speaking from the fog long before you meet him. */
  who: 'mo' | 'monster' | 'voice';
  text: string;
}

export interface StoryLevel {
  id: string;
  chapterId: string;
  /** 1-based position inside the chapter. */
  number: number;
  title: string;
  monsterId: MonsterId;
  /** mini = a mini-boss. final = the Brain Fog, the last level of the story. */
  boss?: 'mini' | 'final';
  /** Bolt and Swoop slip away when beaten, until the castle. */
  runsAway?: boolean;
  /** Games in order; (mini-)bosses switch game as their health drops (one phase per game). */
  games: GameId[];
  /** Gives this level's sums a peso story (see games/logic/market). */
  puzzle?: MarketPuzzle;
  difficulty: Difficulty;
  /** Monster health in hits. Right answers hit; combos hit harder. */
  hp: number;
  timeMs: number;
  intro: StoryLine[];
  win: string;
  lose: string;
}

export interface Chapter {
  id: string;
  number: number;
  /** An extra land beside the main story: finishing the story never depends on it. */
  bonus?: boolean;
  land: string;
  hue: Hue;
  blurb: string;
  /** What the player is here to do, in a few words. */
  goal: string;
  /** The castle key won by finishing this land. */
  key?: string;
  intro: StoryLine[];
  levels: StoryLevel[];
}

export const STORY_CHAPTERS: Chapter[] = STORY_LANDS;
/** Extra lands beside the story, in order. */
export const BONUS_CHAPTERS: Chapter[] = BONUS_LANDS;
export const CHAPTERS: Chapter[] = [...STORY_CHAPTERS, ...BONUS_CHAPTERS];

export const STORY_LEVELS: StoryLevel[] = STORY_CHAPTERS.flatMap((c) => c.levels);
export const BONUS_LEVELS: StoryLevel[] = BONUS_CHAPTERS.flatMap((c) => c.levels);
export const ALL_LEVELS: StoryLevel[] = [...STORY_LEVELS, ...BONUS_LEVELS];

export function getLevel(id: string): StoryLevel | undefined {
  return ALL_LEVELS.find((l) => l.id === id);
}

export function getChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}
