import { describe, expect, it } from '@jest/globals';

import { readBackup, writeBackup, type BackupData } from '@/backup/backup';
import { generateMarketRound, marketTier, type MarketPuzzle } from '@/games/logic/market';
import { createRng } from '@/games/rng';
import { PLAIN_LOOK } from '@/student/wardrobe';
import { ARCHIVE_LIMIT, addToArchive, pack, seedArchive, unpack, weeklyTrend } from '@/progression/archive';
import { MAX_STEPS, MAX_WORKOUTS, saveWorkout, type MyWorkout } from '@/progression/myWorkouts';
import { emptyProfile, emptyStats, type HistoryEntry } from '@/progression/profile';

const NOW = new Date(2026, 11, 23, 12);
const daysAgo = (n: number) => new Date(2026, 11, 23 - n, 12).getTime();
const round = (finishedAt: number, over: Partial<HistoryEntry> = {}): HistoryEntry => ({
  gameId: 'math-rush',
  mode: 'rush',
  difficulty: 'easy',
  score: 120,
  accuracy: 80,
  xp: 15,
  finishedAt,
  ...over,
});

describe('peso puzzles', () => {
  const sum = (text: string) =>
    // Every puzzle is a chain of + and −, where one part may be "riders × fare".
    text
      .replace(/₱/g, '')
      .split(/ (?=[+−] )/)
      .reduce((total, part) => {
        const [, sign, body] = /^([+−] )?(.*)$/.exec(part)!;
        const value = body.split(' × ').reduce((a, n) => a * Number(n), 1);
        return total + (sign?.trim() === '−' ? -value : value);
      }, 0);

  it('always has one right answer that matches the sum on the card', () => {
    for (const puzzle of ['fare', 'basket', 'change'] as MarketPuzzle[]) {
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        for (let seed = 1; seed <= 150; seed++) {
          const r = generateMarketRound(puzzle, difficulty, seed % 25, createRng(seed));
          const { answer, text } = r.prompt.equation;
          expect(sum(text)).toBe(answer);
          expect(answer).toBeGreaterThan(0);
          expect(r.correctId).toBe(String(answer));
          expect(new Set(r.options.map((o) => o.id)).size).toBe(4);
          expect(r.options.filter((o) => o.id === r.correctId)).toHaveLength(1);
        }
      }
    }
  });

  it('steps up as you go, to a cap', () => {
    expect(marketTier('easy', 0)).toBe(0);
    expect(marketTier('easy', 6)).toBe(1);
    expect(marketTier('hard', 99)).toBe(3);
  });
});

describe('long history', () => {
  it('packs and unpacks rounds, and drops damaged ones', () => {
    const e = round(NOW.getTime(), { mode: 'duel', difficulty: 'hard' });
    expect(unpack(JSON.parse(JSON.stringify(pack(e))))).toEqual(e);
    const [t, , mode, diff, score, acc, xp] = pack(e);
    for (const bad of [null, 'x', [], [t, 'nope', mode, diff, score, acc, xp], [t, 'stroop', 99, diff, score, acc, xp]])
      expect(unpack(bad)).toBeNull();
    expect(unpack([-5, 'stroop', mode, diff, score, acc, xp])).toBeNull();
  });

  it('starts from the short history, then keeps the newest rounds up to the limit', () => {
    const recent = [round(3), round(2)];
    expect(addToArchive(seedArchive([], recent), round(4)).map((r) => r.finishedAt)).toEqual([4, 3, 2]);
    expect(seedArchive([round(9)], recent)).toHaveLength(1);
    const full = Array.from({ length: ARCHIVE_LIMIT }, (_, i) => round(ARCHIVE_LIMIT - i));
    const next = addToArchive(full, round(9999));
    expect(next).toHaveLength(ARCHIVE_LIMIT);
    expect(next[0].finishedAt).toBe(9999);
  });

  it('groups rounds into weeks ending today', () => {
    const rounds = [
      round(daysAgo(0), { accuracy: 90 }),
      round(daysAgo(6), { accuracy: 70 }),
      round(daysAgo(7), { accuracy: 50 }),
      round(daysAgo(40)),
    ];
    const t = weeklyTrend(rounds, '2026-12-23', 3);
    expect(t.map((w) => w.rounds)).toEqual([0, 1, 2]);
    expect(t.map((w) => w.accuracy)).toEqual([null, 50, 80]);
    expect(t[2].startKey).toBe('2026-12-17');
  });
});

describe('my workouts', () => {
  const step = { gameId: 'stroop', difficulty: 'easy' } as const;
  const make = (id: string, n = 2): MyWorkout => ({ id, name: ` ${id} `, steps: Array(n).fill(step) });

  it('saves, replaces and limits workouts', () => {
    let list = saveWorkout([], make('a'));
    expect(list[0].name).toBe('a');
    list = saveWorkout(list, { ...make('a', 3), name: '' });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: 'My workout', steps: [step, step, step] });
    expect(saveWorkout([], make('b', 1))).toEqual([]);
    expect(saveWorkout([], make('c', 20))[0].steps).toHaveLength(MAX_STEPS);
    for (let i = 0; i < 10; i++) list = saveWorkout(list, make(`w${i}`));
    expect(list).toHaveLength(MAX_WORKOUTS);
  });
});

describe('backup file', () => {
  const data: BackupData = {
    progress: {
      ...emptyProfile(),
      xp: 900,
      totalGames: 12,
      stats: {
        'math-rush': {
          ...emptyStats(),
          plays: 12,
          totalCorrect: 90,
          totalAttempts: 100,
          bestScore: { timed30: 0, timed60: 0, rush: 206 },
        },
      },
      history: [round(5)],
      streak: { current: 3, longest: 5, lastPlayedKey: '2026-12-22' },
      dailyXp: { '2026-12-22': 40 },
    },
    story: { stars: { 'meadow-1': 3 }, seenIntro: { meadow: true } },
    duel: { wins: { smudge: 2 }, losses: { splash: 1 }, draws: {} },
    outfit: { ...PLAIN_LOOK, hat: 'party' },
    workouts: [{ id: 'w1', name: 'Mine', steps: Array(2).fill({ gameId: 'stroop', difficulty: 'hard' }) }],
    rounds: [round(5)],
  };

  it('brings everything back', () => {
    const read = readBackup(writeBackup(data, NOW));
    expect(read).toEqual({ ok: true, savedAt: NOW.toISOString(), data });
  });

  it('can never give anyone Plus', () => {
    const file = JSON.parse(writeBackup(data, NOW));
    const text = JSON.stringify({
      ...file,
      owned: true,
      entitlements: { owned: true, source: 'store' },
      keptLands: ['caves'],
    });
    const read = readBackup(text);
    expect(read.ok && JSON.stringify(read.data)).not.toMatch(/owned|entitlement|keptLands|"store"/);
    expect(writeBackup(data, NOW)).not.toMatch(/owned|entitlement|kept/);
  });

  it('refuses other files and newer versions', () => {
    for (const text of ['', 'hello', '[]', 'null', '{"format":"other","version":1}'])
      expect(readBackup(text)).toEqual({ ok: false, reason: 'not-backup' });
    expect(readBackup('{"format":"thinkle-backup","version":2}')).toEqual({ ok: false, reason: 'too-new' });
  });

  it('cleans up damaged or edited values instead of trusting them', () => {
    const read = readBackup(
      JSON.stringify({
        format: 'thinkle-backup',
        version: 1,
        progress: { xp: -50, totalGames: 'lots', stats: { nope: {}, stroop: { plays: 2.7 } }, unlocked: { fake: 1 } },
        story: { stars: { 'meadow-1': 99, fake: 3 } },
        duel: { wins: { smudge: null, fake: 4 } },
        outfit: { hat: 'fake', shoes: 'coral' },
        workouts: [{ id: 'x', name: 'x', steps: [{ gameId: 'fake' }] }, 5],
        rounds: [1, null],
      }),
    );
    expect(read.ok && read.data).toMatchObject({
      progress: { xp: 0, totalGames: 0, unlocked: {}, history: [] },
      story: { stars: { 'meadow-1': 3 } },
      duel: { wins: {} },
      outfit: { ...PLAIN_LOOK, shoes: 'coral' },
      workouts: [],
      rounds: [],
    });
    expect(read.ok && Object.keys(read.data.progress.stats)).toEqual(['stroop']);
    expect(read.ok && read.data.progress.stats.stroop!.plays).toBe(2);
    // A file with nothing in it still gives a usable, empty profile.
    expect(readBackup('{"format":"thinkle-backup","version":1}').ok).toBe(true);
  });
});
