import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { readBackup, writeBackup } from '@/backup/backup';
import { collect, restore } from '@/backup/stores';
import { GAME_IDS } from '@/games/registry';
import type { GameId, SessionResult } from '@/games/types';
import { MONSTER_IDS, type MonsterId } from '@/monsters/catalog';
import { needsPlus, rarityOf } from '@/monsters/collection';
import { friendOf, grow, noFriends, playTogether } from '@/monsters/friends';
import { abilitiesForLevel } from '@/progression/abilities';
import { shiftDateKey } from '@/progression/daily';
import { useProgress } from '@/store/progress';
import { useWorld } from '@/store/world';
import { TOP_CASTLE, raiseCastle } from '@/world/castle';
import { goalOf } from '@/world/goal';
import { PROJECTS, RESEARCH_STEPS, noResearch, readResearch, study, withResearch } from '@/world/lab';
import { DECORATION_SPOTS, SPOT_IDS } from '@/world/map';
import { MARKET_AMOUNTS, swap } from '@/world/market';
import {
  QUESTS,
  QUEST_SLOTS,
  collectQuest,
  dealQuests,
  emptyBoard,
  getQuest,
  isDone,
  readBoard,
  swapQuest,
  trackQuests,
  type QuestBoard,
} from '@/world/quests';
import { RESOURCE_IDS, addTo, emptyWallet, type ResourceId, type Wallet } from '@/world/resources';
import { STARTER, gamesFor, rewardFor } from '@/world/rewards';
import { UPGRADE_IDS, boostsOf, nextUpgrade, raiseBuilding, readLevels, startLevels, topLevel } from '@/world/upgrades';
import { emptyVillage, readVillage, type Village } from '@/world/village';
import { DECORATIONS, makeDecoration, place, putAway, readDecorations, spotWith } from '@/world/workshop';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

const none = { workoutCompletedNow: false, challengeCompletedNow: false };
const rich: Wallet = { gold: 9999, wood: 9999, stone: 9999, crystal: 9999 };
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
    accuracy: 90,
    ...r,
  } as SessionResult;
};
const total = (w: Partial<Wallet>) => RESOURCE_IDS.reduce((sum, id) => sum + (w[id] ?? 0), 0);

describe('buildings that grow', () => {
  it('give more at every level, and never pass the castle', () => {
    for (const id of UPGRADE_IDS) {
      let v = { levels: startLevels(), castle: TOP_CASTLE, wallet: rich };
      let last = boostsOf(v.levels, TOP_CASTLE);
      for (let level = 2; level <= topLevel(id); level++) {
        const next = nextUpgrade(id, v.levels, TOP_CASTLE, v.wallet)!;
        expect(next.level).toBe(level);
        v = { ...v, ...raiseBuilding(id, v)! };
        const now = boostsOf(v.levels, TOP_CASTLE);
        expect(now.more + now.crystals).toBeGreaterThan(last.more + last.crystals);
        last = now;
      }
      expect(nextUpgrade(id, v.levels, TOP_CASTLE, rich)).toBeNull();
      expect(raiseBuilding(id, v)).toBeNull();
    }
    expect(nextUpgrade('academy', startLevels(), 1, rich)).toMatchObject({ needsCastle: 2, ready: false });
    expect(raiseBuilding('academy', { levels: startLevels(), castle: 1, wallet: rich })).toBeNull();
    // The mine is still under the Brain Fog.
    expect(raiseBuilding('mine', { levels: startLevels(), castle: 2, wallet: rich })).toBeNull();
    expect(boostsOf(startLevels(), 2).crystals).toBe(0);
  });

  it('add to what a round earns, but only when something was earned', () => {
    const boosts = { more: 0.2, crystals: 4 };
    expect(rewardFor(round(), none, boosts)).toEqual({ gold: 15, crystal: 4 });
    expect(rewardFor(round({ correct: 0, attempts: 9 }), none, boosts)).toEqual({});
    // One lucky tap and quitting never earns more crystals than the round was worth.
    expect(rewardFor(round({ correct: 1, attempts: 1 }), none, boosts)).toEqual({ gold: 2, crystal: 1 });
  });
});

describe('the Research Lab', () => {
  it('makes abilities last longer, and never opens one', () => {
    let v = { research: noResearch(), castle: TOP_CASTLE, wallet: rich };
    for (let i = 0; i < RESEARCH_STEPS; i++) v = { ...v, ...study('boost', 9, v)! };
    expect(study('boost', 9, v)).toBeNull();
    const kit = abilitiesForLevel(2);
    expect(withResearch(kit, noResearch())).toEqual(kit);
    expect(withResearch(kit, v.research)).toEqual({ ...kit, boostMs: kit.boostMs + 3000 });
    expect(withResearch(abilitiesForLevel(1), v.research).boostCharges).toBe(0);
  });

  it('needs the ability, the Lab and the price', () => {
    const v = { research: noResearch(), castle: TOP_CASTLE, wallet: rich };
    for (const p of PROJECTS) {
      expect(study(p.id, p.playerLevel - 1, v)).toBeNull();
      expect(study(p.id, p.playerLevel, v)).not.toBeNull();
    }
    expect(study('boost', 9, { ...v, castle: TOP_CASTLE - 1 })).toBeNull();
    expect(study('boost', 9, { ...v, wallet: emptyWallet() })).toBeNull();
  });
});

describe('the Workshop', () => {
  it('makes each decoration once, for the price shown', () => {
    for (const d of DECORATIONS) {
      const v = { made: [], castle: 2, wallet: rich };
      const done = makeDecoration(d.id, v)!;
      expect(total(rich) - total(done.wallet)).toBe(total(d.price));
      expect(makeDecoration(d.id, { ...v, ...done })).toBeNull();
      expect(makeDecoration(d.id, { ...v, castle: 1 })).toBeNull();
      expect(makeDecoration(d.id, { ...v, wallet: emptyWallet() })).toBeNull();
    }
  });

  it('never loses a decoration when things move', () => {
    const made = ['bench', 'lamp', 'rocket'] as const;
    let placed = place('bench', 'park-1', [...made], {})!;
    placed = place('lamp', 'park-2', [...made], placed)!;
    // Onto each other: they change places.
    placed = place('bench', 'park-2', [...made], placed)!;
    expect(placed).toEqual({ 'park-1': 'lamp', 'park-2': 'bench' });
    // One from the Workshop onto a full spot sends the other one back there.
    placed = place('rocket', 'park-2', [...made], placed)!;
    expect(placed).toEqual({ 'park-1': 'lamp', 'park-2': 'rocket' });
    // To an empty spot, and to the spot where it already is.
    placed = place('lamp', 'home-1', [...made], placed)!;
    expect(placed).toEqual({ 'home-1': 'lamp', 'park-2': 'rocket' });
    expect(place('lamp', 'home-1', [...made], placed)).toEqual(placed);
    expect(putAway('lamp', placed)).toEqual({ 'park-2': 'rocket' });
    expect(spotWith('lamp', putAway('lamp', placed))).toBeNull();
    expect(place('statue', 'park-3', [...made], placed)).toBeNull();
  });

  it('has a place on the map for every spot that can be saved', () => {
    expect(DECORATION_SPOTS.map((s) => s.id).sort()).toEqual([...SPOT_IDS].sort());
  });
});

describe('the Market', () => {
  it('always takes two for one, so swapping back and forth never makes anything', () => {
    for (const get of MARKET_AMOUNTS) {
      const wallet = { gold: 300, wood: 0, stone: 0, crystal: 0 };
      const there = swap('gold', 'wood', get, { castle: 4, wallet })!.wallet;
      expect(there).toEqual({ gold: 300 - get * 2, wood: get, stone: 0, crystal: 0 });
      expect(total(there)).toBeLessThan(total(wallet));
    }
  });

  it('refuses anything else', () => {
    const v = { castle: 4, wallet: rich };
    expect(swap('gold', 'gold', 10, v)).toBeNull();
    for (const odd of [0, -10, 3, NaN, Infinity]) expect(swap('gold', 'wood', odd, v)).toBeNull();
    expect(swap('gold', 'wood', 10, { ...v, castle: 3 })).toBeNull();
    expect(swap('gold', 'wood', 10, { ...v, wallet: { ...rich, gold: 19 } })).toBeNull();
  });
});

describe('quests', () => {
  const board = (...ids: string[]): QuestBoard => ({
    day: '2026-06-01',
    slots: ids.map((id) => ({ id, have: 0 })),
  });

  it('come three at a time, all different, and wait as long as needed', () => {
    const first = dealQuests(emptyBoard(), '2026-06-01');
    for (let day = 1; day <= 28; day++) {
      const slots = dealQuests(emptyBoard(), `2026-02-${String(day).padStart(2, '0')}`).slots;
      expect(new Set(slots.map((q) => Object.keys(getQuest(q!.id)!.reward).join())).size).toBe(QUEST_SLOTS);
    }
    // Weeks later the same quests are still there, with what was done.
    const { board: played } = trackQuests(first, round());
    expect(dealQuests(played, '2026-07-20').slots).toEqual(played.slots);
  });

  it('make room for a new one the next day, not the same day', () => {
    let b = board('duel-1', 'math-25', 'play-5');
    b = trackQuests(b, round({ mode: 'duel', gameId: 'stroop' })).board;
    expect(collectQuest(b, 1)).toBeNull();
    const done = collectQuest(b, 0)!;
    expect(done.reward).toEqual(getQuest('duel-1')!.reward);
    expect(collectQuest(done.board, 0)).toBeNull();
    expect(dealQuests(done.board, b.day).slots[0]).toBeNull();
    const tomorrow = dealQuests(done.board, '2026-06-02');
    expect(tomorrow.slots.every(Boolean)).toBe(true);
    expect(new Set(tomorrow.slots.map((q) => q!.id)).size).toBe(QUEST_SLOTS);
  });

  it('can be swapped for another one, but not once finished', () => {
    const b = board('math-25', 'play-5', 'logic-10');
    const other = swapQuest(b, 0)!;
    expect(b.slots.map((q) => q!.id)).not.toContain(other.slots[0]!.id);
    expect(other.slots.slice(1)).toEqual(b.slots.slice(1));
    const done = trackQuests(board('duel-1', 'play-5', 'logic-10'), round({ mode: 'duel' })).board;
    expect(swapQuest(done, 0)).toBeNull();
  });

  it('count rounds the way they say', () => {
    const after = (id: string, ...rounds: Partial<SessionResult>[]) =>
      rounds.reduce((b, r) => trackQuests(b, round(r)).board, board(id)).slots[0]!.have;
    expect(after('math-25', {}, { gameId: 'color-math', correct: 5 }, { gameId: 'stroop' })).toBe(17);
    expect(after('math-25', { correct: 90, attempts: 90 })).toBe(25);
    expect(after('different-3', {}, {}, { gameId: 'stroop' })).toBe(2);
    expect(after('streak-8', { bestStreak: 6 }, { bestStreak: 3 })).toBe(6);
    expect(after('careful-1', { correct: 6, attempts: 7 })).toBe(0);
    expect(after('careful-1', { correct: 6, attempts: 6 })).toBe(1);
    expect(after('play-5', { correct: 0, attempts: 0 }, { correct: 3, attempts: 3 })).toBe(1);
    expect(after('story-2', {}, { mode: 'story' })).toBe(1);
  });

  it('can each be finished, and say when they are', () => {
    for (const def of QUESTS) {
      expect(total(def.reward)).toBeGreaterThan(0);
      let b: QuestBoard = { day: '', slots: [{ id: def.id, have: 0 }] };
      let finished = 0;
      for (let i = 0; i < 60; i++) {
        const mode = i % 3 === 0 ? 'rush' : i % 3 === 1 ? 'story' : 'duel';
        const r = trackQuests(b, round({ gameId: GAME_IDS[i % 7], mode, correct: 10, attempts: 10, bestStreak: 10 }));
        b = r.board;
        finished += r.finished;
      }
      expect({ id: def.id, done: isDone(b.slots[0]!), finished }).toEqual({ id: def.id, done: true, finished: 1 });
    }
  });
});

describe('the saved village', () => {
  beforeEach(() => {
    useProgress.getState().resetProgress();
    useWorld.getState().resetWorld();
  });
  const today = new Date(2026, 5, 1, 12);
  const world = () => useWorld.getState();

  it('loads a village from before there were quests and decorations', () => {
    const old = { founded: true, castle: 3, wallet: { gold: 5, wood: 6, stone: 7, crystal: 8 }, lastRoundAt: 9 };
    expect(readVillage(old)).toEqual({ ...emptyVillage(), ...old });
  });

  it('survives damage in every part', () => {
    expect(readLevels({ academy: 99, mine: -4 })).toEqual({ academy: topLevel('academy'), mine: 1 });
    expect(readResearch({ boost: 99, freeze: 'x', calm: 1.7 })).toEqual({ boost: RESEARCH_STEPS, freeze: 0, calm: 1 });
    expect(
      readDecorations(['bench', 'bench', 'tank', 4], {
        'park-1': 'bench',
        'park-2': 'bench',
        moon: 'bench',
        'park-3': 'lamp',
      }),
    ).toEqual({ made: ['bench'], placed: { 'park-1': 'bench' } });
    expect(readDecorations(null, [])).toEqual({ made: [], placed: {} });
    const slots = [{ id: 'math-25', have: 999 }, { id: 'math-25', have: 1 }, { id: 'gone', have: 1 }, { id: 'play-5' }];
    expect(readBoard({ day: 'soon', slots })).toEqual({ day: '', slots: [{ id: 'math-25', have: 25 }, null, null] });
    const games = ['stroop', 'stroop', 'chess'];
    expect(readBoard({ slots: [{ id: 'different-3', have: 3, games }] }).slots[0]).toEqual({
      id: 'different-3',
      have: 1,
      games: ['stroop'],
    });
  });

  it('gives quests from castle level 2, counts rounds, and pays once', () => {
    world().visit(today);
    expect(world().quests.slots).toEqual([null, null, null]);
    useWorld.setState({ castle: 2, quests: { day: '2026-06-01', slots: [{ id: 'duel-1', have: 0 }, null, null] } });
    const outcome = useProgress.getState().recordSession(round({ mode: 'duel', finishedAt: today.getTime() }));
    expect(outcome.questsFinished).toBe(1);
    const before = world().wallet;
    expect(world().collect(0)).toEqual(getQuest('duel-1')!.reward);
    expect(world().wallet).toEqual(addTo(before, getQuest('duel-1')!.reward));
    expect(world().collect(0)).toBeNull();
    world().visit(new Date(2026, 5, 2, 9));
    expect(world().quests.slots.every(Boolean)).toBe(true);
  });

  it('changes nothing when something can’t be done', () => {
    const before = JSON.stringify(world());
    expect(world().upgrade('academy')).toBe(false);
    expect(world().study('boost', 9)).toBe(false);
    expect(world().make('bench')).toBe(false);
    expect(world().place('bench', 'park-1')).toBe(false);
    expect(world().swap('gold', 'wood', 10)).toBe(false);
    expect(world().swapQuest(0)).toBe(false);
    expect(JSON.stringify(world())).toBe(before);
  });

  it('travels whole in a backup', () => {
    useWorld.setState({ castle: TOP_CASTLE, wallet: rich });
    expect(world().upgrade('mine')).toBe(true);
    expect(world().study('calm', 9)).toBe(true);
    expect(world().make('rocket')).toBe(true);
    expect(world().place('rocket', 'park-9')).toBe(true);
    world().visit(today);
    const { levels, research, made, placed, quests, wallet } = world();
    const text = writeBackup(collect(), today);
    world().resetWorld();
    expect(world()).toMatchObject({ made: [], placed: {}, levels: startLevels() });
    const read = readBackup(text);
    if (!read.ok) throw new Error('unreadable');
    restore(read.data);
    expect(world()).toMatchObject({ levels, research, made, placed, quests, wallet });
    expect(world().levels.mine).toBe(2);
  });
});

describe('the whole village', () => {
  const finished = (v: Village) =>
    v.castle === TOP_CASTLE &&
    UPGRADE_IDS.every((id) => v.levels[id] === topLevel(id)) &&
    v.made.length === DECORATIONS.length &&
    PROJECTS.every((p) => v.research[p.id] === RESEARCH_STEPS);

  /**
   * Plays a number of rounds every day: the workout, then what is needed most. Builds first, then research, then
   * decorations, then helps creatures grow. Says on which day the castle was finished, on which day everything in
   * the village was, and on which day every creature had grown up.
   */
  function live(rounds: number, difficulty: SessionResult['difficulty'], free: readonly MonsterId[] = []) {
    const right: Partial<Record<GameId, number>> = { 'number-memory': 5, 'reaction-rush': 6, 'pattern-logic': 8 };
    let v: Village = { ...emptyVillage(), wallet: { ...STARTER } };
    let day = 0;
    let key = '2026-06-01';
    let castle = 0;
    let everything = 0;
    const grown = () => free.every((id) => friendOf(v.monsters, id).look === 3);
    v.monsters = { ...noFriends(), companion: free[0] ?? null };
    while (day < 400 && !(finished(v) && grown())) {
      day++;
      key = shiftDateKey(key, 1);
      if (v.castle > 1) v.quests = dealQuests(v.quests, key);
      for (let r = 0; r < rounds; r++) {
        const least = RESOURCE_IDS.reduce((a, b) => (v.wallet[b] < v.wallet[a] ? b : a));
        const need: ResourceId = goalOf(v)?.need ?? least;
        const gameId = r < 3 ? GAME_IDS[(day * 3 + r) % GAME_IDS.length] : gamesFor(need)[0];
        const correct = right[gameId] ?? 12;
        const result = round({ gameId, difficulty, correct, attempts: correct + 2 });
        const bonus = { workoutCompletedNow: r === 2, challengeCompletedNow: false };
        v.wallet = addTo(v.wallet, rewardFor(result, bonus, boostsOf(v.levels, v.castle)));
        v.quests = trackQuests(v.quests, result).board;
        v.monsters = playTogether(v.monsters, free, result).friends;
        for (let slot = 0; slot < QUEST_SLOTS; slot++) {
          const got = collectQuest(v.quests, slot);
          if (got) v = { ...v, quests: got.board, wallet: addTo(v.wallet, got.reward) };
        }
        v = { ...v, ...raiseCastle(v.castle, v.wallet) };
        for (const id of UPGRADE_IDS) v = { ...v, ...raiseBuilding(id, v) };
        if (v.castle === TOP_CASTLE) {
          castle ||= day;
          for (const p of PROJECTS) v = { ...v, ...study(p.id, 9, v) };
          for (const d of DECORATIONS) v = { ...v, ...makeDecoration(d.id, v) };
        }
        if (finished(v)) {
          everything ||= day;
          for (const id of free) v = { ...v, ...grow(id, rarityOf(id), v) };
        }
      }
    }
    return { castle, everything, creatures: day };
  }

  it('has something to save up for, for weeks', () => {
    const easy = live(5, 'easy');
    expect(easy.castle).toBeGreaterThanOrEqual(12);
    expect(easy.castle).toBeLessThanOrEqual(30);
    expect(easy.everything).toBeGreaterThanOrEqual(35);
    expect(easy.everything).toBeLessThanOrEqual(90);
    // Even a lot of hard play lasts longer than a week.
    expect(live(10, 'hard').everything).toBeGreaterThanOrEqual(8);
    // Creatures are one more thing to grow, not a job without an end.
    const access = { plus: false, keptLands: [], keptRivals: [] };
    const inFreeLands = MONSTER_IDS.filter((id) => !needsPlus(id, access));
    const friends = live(5, 'easy', inFreeLands);
    expect(friends.creatures).toBeGreaterThan(friends.everything);
    expect(friends.creatures).toBeLessThanOrEqual(120);
    if (process.env.SHOW_PACE) {
      const players = [5, 10].flatMap((n) => (['easy', 'medium', 'hard'] as const).map((d) => [n, d] as const));
      for (const [n, d] of players) console.log(n, d, live(n, d, inFreeLands), live(n, d, MONSTER_IDS));
    }
  });
});
