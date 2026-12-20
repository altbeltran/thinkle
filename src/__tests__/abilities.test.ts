import { describe, expect, it } from '@jest/globals';

import { RUSH_MIN_REFILL_SHARE, rushRefillMs, rushRefillShare } from '@/games/rush';
import {
  LEVEL_REWARDS,
  abilitiesForLevel,
  hasActiveAbilities,
  nextReward,
  rewardsBetween,
} from '@/progression/abilities';

describe('level rewards', () => {
  it('gives one reward per level from 2 to 10, in order', () => {
    expect(LEVEL_REWARDS.map((r) => r.level)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    // Upgrades only ever strengthen an ability unlocked earlier.
    for (const r of LEVEL_REWARDS.filter((x) => x.upgrade)) {
      expect(LEVEL_REWARDS.some((x) => !x.upgrade && x.ability === r.ability && x.level < r.level)).toBe(true);
    }
  });

  it('starts with no abilities at level 1', () => {
    const kit = abilitiesForLevel(1);
    expect(hasActiveAbilities(kit)).toBe(false);
    expect(kit.shieldCharges).toBe(0);
    expect(kit.headStartMs).toBe(0);
    expect(kit.refillFloor).toBeUndefined();
  });

  it('unlocks and upgrades abilities as you level up', () => {
    expect(abilitiesForLevel(2).boostCharges).toBe(1);
    expect(abilitiesForLevel(3).shieldCharges).toBe(1);
    expect(abilitiesForLevel(4)).toMatchObject({ freezeCharges: 1, freezeMs: 5000 });
    expect(abilitiesForLevel(5).calmCharges).toBe(1);
    expect(abilitiesForLevel(6).boostCharges).toBe(2);
    expect(abilitiesForLevel(7).shieldCharges).toBe(2);
    expect(abilitiesForLevel(8).freezeMs).toBe(8000);
    expect(abilitiesForLevel(9).refillFloor).toBe(0.5);
    expect(abilitiesForLevel(10).headStartMs).toBe(5000);
    // Nothing is ever taken away at higher levels.
    expect(abilitiesForLevel(40)).toEqual(abilitiesForLevel(10));
  });

  it('lists the rewards a level-up unlocks and the next one to aim for', () => {
    expect(rewardsBetween(3, 5).map((r) => r.title)).toEqual(['Freeze', 'Calm Clock']);
    expect(rewardsBetween(4, 4)).toEqual([]);
    expect(nextReward(4)?.title).toBe('Calm Clock');
    expect(nextReward(10)).toBeUndefined();
  });

  it('Golden Refills raises the refill floor', () => {
    expect(rushRefillShare(10_000)).toBe(RUSH_MIN_REFILL_SHARE);
    expect(rushRefillShare(10_000, 0.5)).toBe(0.5);
    expect(rushRefillMs('stroop', { correctSoFar: 10_000, floor: 0.5 })).toBeGreaterThan(
      rushRefillMs('stroop', { correctSoFar: 10_000 }),
    );
  });
});
