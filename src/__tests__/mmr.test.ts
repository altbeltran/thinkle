import { describe, expect, it } from '@jest/globals';

import { MIN_GAIN, RANKS, START_MMR, mmrAfter, nextRank, rankFor, rankProgress, winGain } from '@/match/mmr';

const EVERY = Array.from({ length: 41 }, (_, i) => START_MMR + i * 35);

describe('MMR', () => {
  it('always goes up with a win, and more against someone stronger', () => {
    for (const mine of EVERY) {
      for (const theirs of EVERY) expect(mmrAfter(mine, theirs, 'win')).toBeGreaterThanOrEqual(mine + MIN_GAIN);
    }
    expect(winGain(1200, 1200)).toBe(15);
    expect(winGain(1200, 1500)).toBeGreaterThan(winGain(1200, 1200));
    expect(winGain(1200, 1000)).toBeLessThan(winGain(1200, 1200));
  });

  it('never takes away a rank with a loss, and never adds to a loss', () => {
    for (const mine of EVERY) {
      for (const theirs of EVERY) {
        const after = mmrAfter(mine, theirs, 'lose');
        expect(after).toBeLessThanOrEqual(mine);
        expect(rankFor(after)).toBe(rankFor(mine));
      }
    }
    expect(mmrAfter(START_MMR, 1900, 'lose')).toBe(START_MMR);
  });

  it('is gentler with beginners: an even loss costs less than an even win gives until Crystal', () => {
    const cost = (mmr: number) => mmr - mmrAfter(mmr, mmr, 'lose');
    expect([1050, 1200, 1400, 1600].map(cost)).toEqual([5, 8, 12, 15]);
  });

  it('never costs anything to draw, and rewards drawing with someone stronger', () => {
    expect(mmrAfter(1300, 1300, 'draw')).toBe(1300);
    expect(mmrAfter(1300, 1100, 'draw')).toBe(1300);
    expect(mmrAfter(1300, 1500, 'draw')).toBeGreaterThan(1300);
  });
});

describe('ranks', () => {
  it('climb from the starting MMR without gaps', () => {
    expect(RANKS[0].from).toBe(START_MMR);
    RANKS.slice(1).forEach((r, i) => expect(r.from).toBeGreaterThan(RANKS[i].from));
    expect(rankFor(1099).id).toBe('bronze');
    expect(rankFor(1100).id).toBe('silver');
    expect(rankFor(5000).id).toBe('legend');
  });

  it('know how far the next one is', () => {
    expect(nextRank(1000)!.id).toBe('silver');
    expect(nextRank(5000)).toBeNull();
    expect(rankProgress(1000)).toBe(0);
    expect(rankProgress(1050)).toBe(0.5);
    expect(rankProgress(5000)).toBe(1);
  });
});
