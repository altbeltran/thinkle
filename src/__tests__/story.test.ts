import { describe, expect, it } from '@jest/globals';

import { GAMES } from '@/games/registry';
import { KEY_LANDS, MAP_PAGES, keysWon, pageOf, storyGoal } from '@/story/goal';
import { isMonsterId } from '@/monsters/catalog';
import { ALL_LEVELS, BONUS_LEVELS, CHAPTERS, STORY_CHAPTERS, STORY_LEVELS, getLevel } from '@/story/chapters';
import {
  hitFor,
  isChapterUnlocked,
  isStoryComplete,
  isUnlocked,
  nextInLand,
  nextLevelId,
  phaseGame,
  phaseIndex,
  starsFor,
  storyOutcome,
  totalStars,
  type StarMap,
} from '@/story/rules';

const DIFF_ORDER = { easy: 0, medium: 1, hard: 2 } as const;

describe('story content', () => {
  it('has five story lands and two bonus lands, each ending in a mini-boss or the final boss', () => {
    expect(STORY_CHAPTERS).toHaveLength(5);
    expect(STORY_LEVELS).toHaveLength(50);
    expect(CHAPTERS.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const c of CHAPTERS) {
      expect(c.levels.length).toBeGreaterThanOrEqual(3);
      expect(c.levels.at(-1)!.boss).toBeTruthy();
      expect(c.levels[0].boss).toBeUndefined();
      c.levels.forEach((l, i) => {
        expect(l.chapterId).toBe(c.id);
        expect(l.number).toBe(i + 1);
      });
    }
  });

  it('keeps the one final boss for the very last level', () => {
    expect(ALL_LEVELS.filter((l) => l.boss === 'final').map((l) => l.id)).toEqual(['castle-boss']);
    expect(STORY_LEVELS.at(-1)!.id).toBe('castle-boss');
    // Nobody fights the Brain Fog before that, but he is heard in every land.
    expect(ALL_LEVELS.filter((l) => l.monsterId === 'muddle')).toHaveLength(1);
    for (const c of STORY_CHAPTERS) {
      expect(c.intro.some((line) => line.who === 'voice')).toBe(true);
      expect(c.levels[4].boss).toBe('mini');
      expect(c.levels.slice(0, 4).some((l) => l.boss)).toBe(false);
    }
  });

  it('still has every level id that is saved on phones from before lands grew', () => {
    for (const land of ['meadow', 'falls', 'caves', 'peaks', 'castle', 'fiesta', 'lantern']) {
      for (const n of ['1', '2', '3', '4', 'boss']) expect(getLevel(`${land}-${n}`)).toBeDefined();
    }
  });

  it('uses unique ids, real games and known monsters', () => {
    const ids = ALL_LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const gameIds = new Set(GAMES.map((g) => g.id));
    for (const l of ALL_LEVELS) {
      expect(l.games.length).toBeGreaterThan(0);
      l.games.forEach((g) => expect(gameIds.has(g)).toBe(true));
      expect(isMonsterId(l.monsterId)).toBe(true);
      expect(l.hp).toBeGreaterThan(0);
      expect(l.timeMs).toBeGreaterThan(0);
      expect(l.intro.length).toBeGreaterThan(0);
      expect(l.win && l.lose).toBeTruthy();
    }
    expect(getLevel('meadow-1')?.title).toBeTruthy();
    expect(getLevel('nope')).toBeUndefined();
    expect(isMonsterId('nope')).toBe(false);
  });

  it('bosses switch games and the difficulty never drops from land to land', () => {
    for (const l of ALL_LEVELS.filter((x) => x.boss)) expect(l.games.length).toBeGreaterThan(1);
    const landMax = STORY_CHAPTERS.map((c) => Math.max(...c.levels.map((l) => DIFF_ORDER[l.difficulty])));
    landMax.forEach((d, i) => i > 0 && expect(d).toBeGreaterThanOrEqual(landMax[i - 1]));
    expect(STORY_LEVELS[0].difficulty).toBe('easy');
    expect(STORY_LEVELS.at(-1)!.difficulty).toBe('hard');
  });
});

describe('story rules', () => {
  it('opens levels one at a time', () => {
    const none: StarMap = {};
    expect(isUnlocked('meadow-1', none)).toBe(true);
    expect(isUnlocked('meadow-2', none)).toBe(false);
    expect(isUnlocked('meadow-2', { 'meadow-1': 1 })).toBe(true);
    expect(isUnlocked('falls-1', { 'meadow-1': 3 })).toBe(false);
    expect(isUnlocked('unknown', none)).toBe(false);
    // A level that was already beaten stays open when new levels appear before it.
    expect(isUnlocked('meadow-boss', { 'meadow-4': 2 })).toBe(false);
    expect(isUnlocked('meadow-boss', { 'meadow-4': 2, 'meadow-boss': 1 })).toBe(true);
    expect(isChapterUnlocked(CHAPTERS[1], { 'meadow-boss': 1 })).toBe(true);
    expect(nextLevelId('meadow-boss')).toBe('falls-1');
    expect(nextLevelId(STORY_LEVELS.at(-1)!.id)).toBeNull();
  });

  it('suggests the first unbeaten level in a land, then the first without all its stars', () => {
    const meadow = CHAPTERS[0];
    const all = Object.fromEntries(meadow.levels.map((l) => [l.id, 3]));
    expect(nextInLand(meadow, {}).id).toBe('meadow-1');
    expect(nextInLand(meadow, { 'meadow-1': 1, 'meadow-2': 2 }).id).toBe('meadow-3');
    expect(nextInLand(meadow, { ...all, 'meadow-2': 1 }).id).toBe('meadow-2');
    expect(nextInLand(meadow, all).id).toBe('meadow-boss');
  });

  it('keeps the bonus lands on their own path, open from the start', () => {
    expect(isUnlocked('fiesta-1', {})).toBe(true);
    expect(isUnlocked('fiesta-2', {})).toBe(false);
    expect(isUnlocked('lantern-1', { 'fiesta-boss': 1 })).toBe(true);
    expect(isUnlocked('lantern-1', { 'castle-boss': 3 })).toBe(false);
    expect(nextLevelId('fiesta-boss')).toBe('lantern-1');
    expect(nextLevelId(BONUS_LEVELS.at(-1)!.id)).toBeNull();
    // Finishing the story never needs a bonus level, and a bonus win never announces the ending.
    const story: StarMap = Object.fromEntries(STORY_LEVELS.map((l) => [l.id, 1]));
    expect(isStoryComplete(story)).toBe(true);
    const boss = getLevel('lantern-boss')!;
    const win = storyOutcome(boss, story, { damage: boss.hp, remainingMs: 1, elapsedMs: 1 });
    expect(win).toMatchObject({ won: true, chapterCleared: true, storyComplete: false });
  });

  it('sets a goal: four keys, then the Brain Fog', () => {
    const land = (id: string, from = 0): StarMap =>
      Object.fromEntries(
        CHAPTERS.find((c) => c.id === id)!
          .levels.slice(from)
          .map((l) => [l.id, 1]),
      );
    expect(KEY_LANDS.map((c) => c.key)).toEqual(['Color Key', 'Number Key', 'Memory Key', 'Star Key']);
    expect(storyGoal({})).toMatchObject({ land: { id: 'meadow' }, left: 10 });
    expect(storyGoal({ 'meadow-1': 3 })).toMatchObject({ land: { id: 'meadow' }, left: 9 });
    expect(keysWon(land('meadow'))).toBe(1);
    const keys = { ...land('meadow'), ...land('falls'), ...land('caves'), ...land('peaks') };
    expect(keysWon(keys)).toBe(4);
    expect(storyGoal(keys)).toMatchObject({ land: { id: 'castle' }, left: 10 });
    expect(storyGoal({ ...keys, ...land('castle') })).toBeNull();
    // A key won when lands were shorter still counts.
    expect(keysWon({ 'meadow-boss': 1 })).toBe(1);
  });

  it('shows five levels on a map screen, and every level exactly once', () => {
    expect(MAP_PAGES.flatMap((p) => p.levels)).toEqual(ALL_LEVELS);
    MAP_PAGES.forEach((p) => expect(p.levels).toHaveLength(5));
    expect(MAP_PAGES[pageOf('meadow-boss')]).toMatchObject({ land: { id: 'meadow' }, part: 2, parts: 2 });
    expect(MAP_PAGES[pageOf('fiesta-1')]).toMatchObject({ part: 1, parts: 1 });
    expect(pageOf('nope')).toBe(0);
  });

  it('hits harder on a combo, up to a cap', () => {
    expect(hitFor(1)).toBe(1);
    expect(hitFor(5)).toBe(2);
    expect(hitFor(10)).toBe(3);
    expect(hitFor(50)).toBe(3);
  });

  it('moves bosses to the next game as their health drops', () => {
    const boss = { games: ['color-match', 'stroop'] as const, hp: 18 };
    const b = { games: [...boss.games], hp: boss.hp };
    expect(phaseGame(b, 0)).toBe('color-match');
    expect(phaseGame(b, 8)).toBe('color-match');
    expect(phaseGame(b, 9)).toBe('stroop');
    expect(phaseIndex(b, 999)).toBe(1);
    expect(phaseIndex({ games: ['math-rush'], hp: 10 }, 9)).toBe(0);
    const four = { games: getLevel('castle-boss')!.games, hp: 28 };
    expect([0, 7, 14, 21].map((d) => phaseIndex(four, d))).toEqual([0, 1, 2, 3]);
  });

  it('gives stars for time left', () => {
    expect(starsFor(false, 30_000, 40_000)).toBe(0);
    expect(starsFor(true, 0, 40_000)).toBe(1);
    expect(starsFor(true, 10_000, 40_000)).toBe(2);
    expect(starsFor(true, 20_000, 40_000)).toBe(3);
  });

  it('summarises wins, losses, unlocks and replays', () => {
    const first = getLevel('meadow-1')!;
    const lost = storyOutcome(first, {}, { damage: 3, remainingMs: 0, elapsedMs: 21_000 });
    expect(lost).toMatchObject({ won: false, stars: 0, unlockedLevelId: null, firstClear: false });

    const won = storyOutcome(first, {}, { damage: 99, remainingMs: 25_000, elapsedMs: 21_000 });
    expect(won).toMatchObject({
      won: true,
      stars: 3,
      firstClear: true,
      unlockedLevelId: 'meadow-2',
      damage: 8,
      elapsedMs: 21_000,
    });

    const replay = storyOutcome(first, { 'meadow-1': 3 }, { damage: 8, remainingMs: 1000, elapsedMs: 21_000 });
    expect(replay).toMatchObject({ won: true, stars: 1, firstClear: false, improved: false, unlockedLevelId: null });

    const boss = storyOutcome(getLevel('meadow-boss')!, {}, { damage: 18, remainingMs: 1000, elapsedMs: 21_000 });
    expect(boss).toMatchObject({ won: true, chapterCleared: true, storyComplete: false });
    const halfway = storyOutcome(getLevel('meadow-5')!, {}, { damage: 99, remainingMs: 1000, elapsedMs: 21_000 });
    expect(halfway).toMatchObject({ won: true, chapterCleared: false, unlockedLevelId: 'meadow-6' });
  });

  it('finishes the story on the final boss', () => {
    const allButLast: StarMap = Object.fromEntries(STORY_LEVELS.slice(0, -1).map((l) => [l.id, 1]));
    expect(isStoryComplete(allButLast)).toBe(false);
    const last = STORY_LEVELS.at(-1)!;
    const done = storyOutcome(last, allButLast, { damage: last.hp, remainingMs: 0, elapsedMs: 21_000 });
    expect(done.storyComplete).toBe(true);
    expect(done.unlockedLevelId).toBeNull();
    expect(totalStars({ ...allButLast, [last.id]: 3 })).toEqual({
      earned: STORY_LEVELS.length + 2,
      max: STORY_LEVELS.length * 3,
    });
  });
});
