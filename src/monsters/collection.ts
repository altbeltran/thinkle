import { GAMES, type Skill } from '@/games/registry';
import type { GameId } from '@/games/types';
import { canEnterLand, type Access } from '@/plus/access';
import type { GameStats } from '@/progression/profile';
import { ALL_LEVELS, CHAPTERS, type StoryLevel } from '@/story/chapters';
import { lastLevel } from '@/story/goal';
import type { StarMap } from '@/story/rules';
import { MONSTER_IDS, getMonster, type MonsterId } from './catalog';

/**
 * Which creatures are free. Nothing here is saved: it follows from the story and from the games
 * played, so everyone who played before this existed has their friends from the first day.
 */

/** How hard the task was that frees a creature. Never a matter of luck. */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type Stats = Partial<Record<GameId, Pick<GameStats, 'plays'>>>;

/** Rounds of its skill that bring one of the friends who aren't in the story. */
export const ROUNDS_TO_MEET = 10;

/** The first level that sets a creature free. Bolt and Swoop only stop running away in the castle. */
export function levelThatFrees(id: MonsterId): StoryLevel | null {
  return ALL_LEVELS.find((l) => l.monsterId === id && !l.runsAway) ?? null;
}

export function rarityOf(id: MonsterId): Rarity {
  const level = levelThatFrees(id);
  if (!level) return 'rare';
  if (level.boss === 'final') return 'legendary';
  if (!level.boss) return 'common';
  return CHAPTERS.some((c) => lastLevel(c) === level) ? 'epic' : 'rare';
}

export function roundsOf(skill: Skill, stats: Stats): number {
  return GAMES.filter((g) => g.skill === skill).reduce((n, g) => n + (stats[g.id]?.plays ?? 0), 0);
}

const freeIn = (stars: StarMap) =>
  new Set(ALL_LEVELS.filter((l) => !l.runsAway && (stars[l.id] ?? 0) > 0).map((l) => l.monsterId));

/** Every free creature, in the order of the collection. */
export function freeMonsters(stars: StarMap, stats: Stats): MonsterId[] {
  const free = freeIn(stars);
  return MONSTER_IDS.filter(
    (id) => free.has(id) || (!levelThatFrees(id) && roundsOf(getMonster(id).skill, stats) >= ROUNDS_TO_MEET),
  );
}

/** A creature that only lives in lands this player can't enter without Plus. */
export function needsPlus(id: MonsterId, access: Access): boolean {
  const level = levelThatFrees(id);
  return !!level && !canEnterLand(access, level.chapterId);
}
