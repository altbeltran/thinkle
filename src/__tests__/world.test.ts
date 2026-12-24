import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { readBackup, writeBackup } from '@/backup/backup';
import { collect, restore } from '@/backup/stores';
import { GAME_IDS } from '@/games/registry';
import type { SessionResult } from '@/games/types';
import { useProgress } from '@/store/progress';
import { useWorld } from '@/store/world';
import { BUILDINGS, isOpen, openedBy } from '@/world/buildings';
import { TOP_CASTLE, nextCastle, raiseCastle } from '@/world/castle';
import {
  MAX_HELD,
  RESOURCE_IDS,
  addTo,
  emptyWallet,
  inWords,
  missingFor,
  pay,
  readWallet,
  shortAmount,
} from '@/world/resources';
import {
  PAST_PLAY_LIMIT,
  ROUND_LIMIT,
  STARTER,
  gamesFor,
  resourceFor,
  rewardFor,
  startingWallet,
} from '@/world/rewards';
import { emptyVillage, readVillage } from '@/world/village';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

const none = { workoutCompletedNow: false, challengeCompletedNow: false };
const round = (over: Partial<SessionResult> = {}): SessionResult => {
  const r = { correct: 12, attempts: 13, ...over };
  return {
    gameId: 'math-rush',
    mode: 'rush',
    difficulty: 'easy',
    score: 100,
    bestStreak: 5,
    durationMs: 45_000,
    finishedAt: 1000,
    ...r,
    accuracy: r.attempts ? Math.round((100 * r.correct) / r.attempts) : 0,
  } as SessionResult;
};
const rich = { gold: 9999, wood: 9999, stone: 9999, crystal: 9999 };

describe('resources', () => {
  it('pays in full or not at all', () => {
    const wallet = { ...emptyWallet(), gold: 50, wood: 10 };
    expect(pay(wallet, { gold: 40, wood: 30 })).toBeNull();
    expect(missingFor(wallet, { gold: 40, wood: 30 })).toEqual({ wood: 20 });
    expect(pay(wallet, { gold: 40, wood: 10 })).toEqual({ gold: 10, wood: 0, stone: 0, crystal: 0 });
    expect(wallet.gold).toBe(50);
  });

  it('never goes below zero, above the limit, or into fractions', () => {
    expect(readWallet({ gold: -5, wood: 2.9, stone: 'lots', crystal: Infinity })).toEqual({
      gold: 0,
      wood: 2,
      stone: 0,
      crystal: 0,
    });
    expect(readWallet(null)).toEqual(emptyWallet());
    expect(addTo({ ...emptyWallet(), gold: MAX_HELD }, { gold: 5 }).gold).toBe(MAX_HELD);
    // A negative reward or price can't be used to take or make resources.
    expect(addTo(emptyWallet(), { gold: -5 }).gold).toBe(0);
    expect(pay(emptyWallet(), { gold: -5 })).toEqual(emptyWallet());
  });

  it('can be read out loud', () => {
    expect(inWords({ gold: 18 })).toBe('18 Gold');
    expect(inWords({ gold: 18, stone: 2, crystal: 3 })).toBe('18 Gold, 2 Stone and 3 Crystals');
  });
});

describe('what a round earns', () => {
  it('pays every game, and every resource has a game', () => {
    for (const gameId of GAME_IDS) {
      const earned = rewardFor(round({ gameId, correct: 6, attempts: 6 }), none);
      expect(Object.keys(earned)).toEqual([resourceFor(gameId)]);
      expect(gamesFor(resourceFor(gameId))).toContain(gameId);
    }
    for (const id of RESOURCE_IDS) expect(gamesFor(id).length).toBeGreaterThan(0);
  });

  it('pays more for harder play, up to a limit', () => {
    const gold = (over: Partial<SessionResult>) => rewardFor(round(over), none).gold;
    expect(gold({ difficulty: 'easy' })).toBeLessThan(gold({ difficulty: 'medium' })!);
    expect(gold({ difficulty: 'medium' })).toBeLessThan(gold({ difficulty: 'hard' })!);
    expect(gold({ correct: 500, attempts: 500 })).toBe(ROUND_LIMIT);
  });

  it('gives nothing for tapping without looking', () => {
    // One in four is what blind tapping gets.
    expect(rewardFor(round({ correct: 25, attempts: 100 }), none)).toEqual({});
    expect(rewardFor(round({ correct: 0, attempts: 0 }), none)).toEqual({});
  });

  it('adds the daily bonuses', () => {
    const nothing = round({ correct: 0, attempts: 1 });
    expect(rewardFor(nothing, { ...none, workoutCompletedNow: true })).toEqual({
      gold: 15,
      wood: 15,
      stone: 15,
      crystal: 15,
    });
    expect(rewardFor(nothing, { ...none, challengeCompletedNow: true })).toEqual({ crystal: 20 });
  });
});

describe('the castle', () => {
  it('opens something at every level, and tops out at 5', () => {
    expect([1, 2, 3, 4, 5].map((l) => openedBy(l).map((b) => b.id))).toEqual([
      [],
      ['sanctuary', 'workshop'],
      ['hall', 'mine'],
      ['garden', 'market'],
      ['lab'],
    ]);
    expect(BUILDINGS.filter((b) => isOpen(b.id, 1)).map((b) => b.id)).toEqual(['castle', 'academy', 'arena']);
    expect(nextCastle(TOP_CASTLE, rich)).toBeNull();
    expect(raiseCastle(TOP_CASTLE, rich)).toBeNull();
  });

  it('costs more each time, and never asks for something it did not show', () => {
    let last = 0;
    for (let l = 1; l < TOP_CASTLE; l++) {
      const next = nextCastle(l, rich)!;
      const total = Object.values(next.price).reduce((a, b) => a + b, 0);
      expect(total).toBeGreaterThan(last);
      last = total;
      const built = raiseCastle(l, rich)!;
      for (const id of RESOURCE_IDS) expect(rich[id] - built.wallet[id]).toBe(next.price[id] ?? 0);
    }
  });

  it('is quick at first and takes a few weeks to finish at an easy pace', () => {
    // Someone playing five rounds a day on easy: the three workout games, then what the castle needs most.
    let wallet = { ...STARTER };
    let castle = 1;
    const reached: Record<number, number> = {};
    for (let day = 1; day <= 60 && castle < TOP_CASTLE; day++) {
      for (let r = 0; r < 5; r++) {
        const need = nextCastle(castle, wallet)?.missing ?? {};
        const most = RESOURCE_IDS.reduce((a, b) => ((need[b] ?? 0) > (need[a] ?? 0) ? b : a));
        const gameId = r < 3 ? GAME_IDS[(day * 3 + r) % GAME_IDS.length] : gamesFor(most)[0];
        const right = { 'number-memory': 5, 'reaction-rush': 6, 'pattern-logic': 8 }[gameId as string] ?? 12;
        const bonus = { workoutCompletedNow: r === 2, challengeCompletedNow: false };
        wallet = addTo(wallet, rewardFor(round({ gameId, correct: right, attempts: right + 2 }), bonus));
        const built = raiseCastle(castle, wallet);
        if (built) ({ castle, wallet } = built);
        if (built) reached[castle] = day;
      }
    }
    expect(reached[2]).toBe(1);
    expect(reached[3]).toBeLessThanOrEqual(5);
    expect(reached[5]).toBeGreaterThanOrEqual(12);
    expect(reached[5]).toBeLessThanOrEqual(28);
  });
});

describe('the saved village', () => {
  beforeEach(() => {
    useProgress.getState().resetProgress();
    useWorld.getState().resetWorld();
  });

  it('thanks people for games they played before it existed, once', () => {
    expect(startingWallet({})).toEqual(STARTER);
    const before = startingWallet({ 'math-rush': { totalCorrect: 40 }, stroop: { totalCorrect: 100_000 } });
    expect(before.gold).toBe(STARTER.gold + 40);
    expect(before.stone).toBe(STARTER.stone + PAST_PLAY_LIMIT);
    useWorld.getState().found({});
    expect(useWorld.getState().wallet).toEqual(STARTER);
  });

  it('is paid through the one place that saves rounds, and never twice', () => {
    const result = round({ finishedAt: 5000 });
    const outcome = useProgress.getState().recordSession(result);
    expect(outcome.earned!.gold).toBe(12);
    const held = useWorld.getState().wallet;
    expect(held.gold).toBeGreaterThan(STARTER.gold);
    expect(useWorld.getState().earn(result, outcome, [])).toEqual({ earned: {}, questsFinished: 0, closer: [] });
    expect(useWorld.getState().wallet).toEqual(held);
  });

  it('only builds what can be paid for', () => {
    expect(useWorld.getState().raise()).toBe(false);
    expect(useWorld.getState()).toMatchObject({ castle: 1, wallet: STARTER });
    useWorld.setState({ wallet: { ...STARTER, gold: 41, wood: 30 } });
    expect(useWorld.getState().raise()).toBe(true);
    expect(useWorld.getState()).toMatchObject({ castle: 2, wallet: { gold: 1, wood: 0 } });
  });

  it('survives a damaged save', () => {
    expect(readVillage({ castle: 99, wallet: 'x', founded: 'yes' })).toMatchObject({
      castle: TOP_CASTLE,
      founded: false,
    });
    expect(readVillage({ castle: -3 }).castle).toBe(1);
    expect(readVillage(undefined)).toEqual(emptyVillage());
    expect(readVillage('nonsense')).toEqual(emptyVillage());
  });

  it('travels in a backup, and older backups still work', () => {
    useWorld.setState({ castle: 3, wallet: { gold: 7, wood: 8, stone: 9, crystal: 1 } });
    const text = writeBackup(collect(), new Date());
    useWorld.getState().resetWorld();
    const read = readBackup(text);
    if (!read.ok) throw new Error('unreadable');
    restore(read.data);
    expect(useWorld.getState()).toMatchObject({ founded: true, castle: 3, wallet: { gold: 7, wood: 8 } });

    // From before the village: one that has been built up is kept, a new one starts from the backup's games.
    const { village: _, ...old } = read.data;
    restore(old);
    expect(useWorld.getState().castle).toBe(3);
    useWorld.getState().resetWorld();
    restore({
      ...old,
      progress: { ...old.progress, stats: { 'math-rush': { totalCorrect: 30 } as never } },
    });
    expect(useWorld.getState()).toMatchObject({ castle: 1, wallet: { gold: STARTER.gold + 30 } });
  });
});

describe('amounts at the top of the village', () => {
  it('stay short enough to fit, and never round up', () => {
    expect([0, 999, 1_250, 9_999, 12_590, 99_999, 125_900, 999_999].map((n) => shortAmount(n))).toEqual([
      '0',
      '999',
      '1,250',
      '9,999',
      '12.5k',
      '99.9k',
      '125k',
      '999k',
    ]);
    expect([999, 1_290, 9_999, 12_900, 999_999].map((n) => shortAmount(n, true))).toEqual([
      '999',
      '1.2k',
      '9.9k',
      '12k',
      '999k',
    ]);
  });
});
