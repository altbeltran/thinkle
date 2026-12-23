import { describe, expect, it } from '@jest/globals';

import { GAMES } from '@/games/registry';
import { ALL_LEVELS, CHAPTERS, MONSTERS, getLevel, getMonster } from '@/story/chapters';
import {
  currentLevel,
  hitFor,
  isChapterUnlocked,
  isStoryComplete,
  isUnlocked,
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
  it('has five lands, each ending in a boss', () => {
    expect(CHAPTERS).toHaveLength(5);
    for (const c of CHAPTERS) {
      expect(c.levels.length).toBeGreaterThanOrEqual(3);
      expect(c.levels.at(-1)!.boss).toBe(true);
      expect(c.levels.filter((l) => l.boss)).toHaveLength(1);
      c.levels.forEach((l, i) => {
        expect(l.chapterId).toBe(c.id);
        expect(l.number).toBe(i + 1);
      });
    }
  });

  it('uses unique ids, real games and known monsters', () => {
    const ids = ALL_LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const gameIds = new Set(GAMES.map((g) => g.id));
    for (const l of ALL_LEVELS) {
      expect(l.games.length).toBeGreaterThan(0);
      l.games.forEach((g) => expect(gameIds.has(g)).toBe(true));
      expect(MONSTERS[l.monsterId]).toBeDefined();
      expect(l.hp).toBeGreaterThan(0);
      expect(l.timeMs).toBeGreaterThan(0);
      expect(l.intro.length).toBeGreaterThan(0);
      expect(l.win && l.lose).toBeTruthy();
    }
    expect(getLevel('meadow-1')?.title).toBeTruthy();
    expect(getLevel('nope')).toBeUndefined();
    expect(() => getMonster('nope')).toThrow();
  });

  it('bosses switch games and the difficulty never drops from land to land', () => {
    for (const l of ALL_LEVELS.filter((x) => x.boss)) expect(l.games.length).toBeGreaterThan(1);
    const landMax = CHAPTERS.map((c) => Math.max(...c.levels.map((l) => DIFF_ORDER[l.difficulty])));
    landMax.forEach((d, i) => i > 0 && expect(d).toBeGreaterThanOrEqual(landMax[i - 1]));
    expect(ALL_LEVELS[0].difficulty).toBe('easy');
    expect(ALL_LEVELS.at(-1)!.difficulty).toBe('hard');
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
    expect(isChapterUnlocked(CHAPTERS[1], { 'meadow-boss': 1 })).toBe(true);
    expect(currentLevel(none).id).toBe('meadow-1');
    expect(currentLevel({ 'meadow-1': 2 }).id).toBe('meadow-2');
    expect(nextLevelId('meadow-boss')).toBe('falls-1');
    expect(nextLevelId(ALL_LEVELS.at(-1)!.id)).toBeNull();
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
    expect(boss.chapterCleared).toBe(true);
  });

  it('finishes the story on the final boss', () => {
    const allButLast: StarMap = Object.fromEntries(ALL_LEVELS.slice(0, -1).map((l) => [l.id, 1]));
    expect(isStoryComplete(allButLast)).toBe(false);
    const last = ALL_LEVELS.at(-1)!;
    const done = storyOutcome(last, allButLast, { damage: last.hp, remainingMs: 0, elapsedMs: 21_000 });
    expect(done.storyComplete).toBe(true);
    expect(done.unlockedLevelId).toBeNull();
    expect(totalStars({ ...allButLast, [last.id]: 3 })).toEqual({
      earned: ALL_LEVELS.length + 2,
      max: ALL_LEVELS.length * 3,
    });
  });
});
