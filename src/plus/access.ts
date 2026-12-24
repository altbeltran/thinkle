import { RIVALS, isRivalUnlocked, type Rival } from '@/duel/rules';
import {
  ALL_LEVELS,
  BONUS_CHAPTERS,
  BONUS_LEVELS,
  CHAPTERS,
  STORY_CHAPTERS,
  STORY_LEVELS,
  type Chapter,
  type StoryLevel,
} from '@/story/chapters';
import { isChapterUnlocked, isUnlocked, type StarMap } from '@/story/rules';

/**
 * What belongs to Thinkle Plus. Everything not named here is free, forever.
 *
 * "Part of Plus" is separate from "locked by progress": a player still has to
 * beat the level before it, and the screens show the two with different icons
 * and words.
 */
export const FREE_LANDS: readonly string[] = ['meadow', 'falls'];
export const FREE_RIVALS: readonly string[] = ['smudge', 'splash'];

/** What this player may open. */
export interface Access {
  plus: boolean;
  /** Lands and rivals someone had already opened before Plus existed: theirs to keep. */
  keptLands: readonly string[];
  keptRivals: readonly string[];
}

export function canEnterLand(access: Access, chapterId: string): boolean {
  return access.plus || FREE_LANDS.includes(chapterId) || access.keptLands.includes(chapterId);
}

export function canMeetRival(access: Access, rivalId: string): boolean {
  return access.plus || FREE_RIVALS.includes(rivalId) || access.keptRivals.includes(rivalId);
}

/** Both checks together: the land is open to this player, and the level before it is beaten. */
export function canPlayLevel(access: Access, level: StoryLevel, stars: StarMap): boolean {
  return canEnterLand(access, level.chapterId) && isUnlocked(level.id, stars);
}

export function canDuel(access: Access, rivalId: string, wins: Record<string, number>): boolean {
  return canMeetRival(access, rivalId) && isRivalUnlocked(rivalId, wins);
}

/** The toughest rival this player can challenge right now. The Rookie is always open. */
export function toughestRival(access: Access, wins: Record<string, number>): Rival {
  return RIVALS.filter((r) => canDuel(access, r.id, wins)).at(-1) ?? RIVALS[0];
}

/** Lands whose stars count towards this player's total: bonus lands only once they can enter them. */
export function countedLands(access: Access): Chapter[] {
  return CHAPTERS.filter((c) => !c.bonus || canEnterLand(access, c.id));
}

export interface WhereNext {
  level: StoryLevel;
  /** play = go on, plus = the next land is part of Plus, done = every open level is beaten. */
  state: 'play' | 'plus' | 'done';
}

/**
 * Where the story continues: on from the furthest level beaten, then any level that was
 * skipped (an update can add levels behind a player), then the bonus lands.
 */
export function whereNext(access: Access, stars: StarMap): WhereNext {
  const unbeaten = (l: StoryLevel) => !((stars[l.id] ?? 0) > 0);
  const furthest = STORY_LEVELS.map((l) => !unbeaten(l)).lastIndexOf(true);
  const ahead: StoryLevel | undefined = STORY_LEVELS[furthest + 1];
  if (ahead && canEnterLand(access, ahead.chapterId)) return { level: ahead, state: 'play' };
  const skipped = STORY_LEVELS.find((l) => unbeaten(l) && canEnterLand(access, l.chapterId));
  if (skipped) return { level: skipped, state: 'play' };
  if (ahead) return { level: ahead, state: 'plus' };
  const bonus = BONUS_LEVELS.find((l) => unbeaten(l) && canEnterLand(access, l.chapterId));
  if (bonus) return { level: bonus, state: 'play' };
  return { level: STORY_LEVELS[STORY_LEVELS.length - 1], state: 'done' };
}

/** Players who were already past the free lands and rivals when Plus arrived keep what they had opened. */
export function alreadyOpened(
  stars: StarMap,
  wins: Record<string, number>,
): { keptLands: string[]; keptRivals: string[] } {
  return {
    keptLands: STORY_CHAPTERS.filter((c) => !FREE_LANDS.includes(c.id) && isChapterUnlocked(c, stars)).map((c) => c.id),
    keptRivals: RIVALS.filter((r) => !FREE_RIVALS.includes(r.id) && isRivalUnlocked(r.id, wins)).map((r) => r.id),
  };
}

/** Numbers shown on the Plus screen, counted from the real content so they can't go stale. */
export const PLUS_COUNTS = {
  lands: CHAPTERS.filter((c) => !FREE_LANDS.includes(c.id)).length,
  levels: ALL_LEVELS.filter((l) => !FREE_LANDS.includes(l.chapterId)).length,
  bonusLands: BONUS_CHAPTERS.length,
  rivals: RIVALS.filter((r) => !FREE_RIVALS.includes(r.id)).length,
} as const;
