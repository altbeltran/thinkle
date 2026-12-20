/**
 * Level rewards: abilities for Rush rounds.
 *
 * Every reward is earned by reaching a level — nothing is bought, random, or lost. Abilities
 * recharge at the start of every Rush round, so there's nothing to hoard or grind for.
 * Upgrades make an ability you already have stronger.
 */

export type AbilityId = 'boost' | 'shield' | 'freeze' | 'calm' | 'golden' | 'headStart';

export interface LevelReward {
  level: number;
  ability: AbilityId;
  title: string;
  description: string;
  /** True when this reward strengthens an ability unlocked earlier. */
  upgrade?: boolean;
}

export const LEVEL_REWARDS: LevelReward[] = [
  {
    level: 2,
    ability: 'boost',
    title: 'Time Boost',
    description: 'Tap for +5 seconds, once per Rush.',
  },
  {
    level: 3,
    ability: 'shield',
    title: 'Streak Shield',
    description: 'Your first miss in a Rush keeps your streak and combo.',
  },
  {
    level: 4,
    ability: 'freeze',
    title: 'Freeze',
    description: 'Tap to stop the clock for 5 seconds, once per Rush.',
  },
  {
    level: 5,
    ability: 'calm',
    title: 'Calm Clock',
    description: 'Tap to slow the clock back to normal speed for 10 seconds, once per Rush.',
  },
  {
    level: 6,
    ability: 'boost',
    title: 'Double Boost',
    description: 'Time Boost can be used twice per Rush.',
    upgrade: true,
  },
  {
    level: 7,
    ability: 'shield',
    title: 'Super Shield',
    description: 'Streak Shield saves your streak from two misses.',
    upgrade: true,
  },
  {
    level: 8,
    ability: 'freeze',
    title: 'Deep Freeze',
    description: 'Freeze stops the clock for 8 seconds.',
    upgrade: true,
  },
  {
    level: 9,
    ability: 'golden',
    title: 'Golden Refills',
    description: 'Refills never shrink below half their size.',
  },
  {
    level: 10,
    ability: 'headStart',
    title: 'Head Start',
    description: 'Every Rush starts with 5 extra seconds.',
  },
];

/** Everything a player can use in a Rush round at a given level. Zero means locked. */
export interface AbilityKit {
  boostCharges: number;
  boostMs: number;
  shieldCharges: number;
  freezeCharges: number;
  freezeMs: number;
  calmCharges: number;
  calmMs: number;
  /** Smallest share of the starting refill a right answer can give (undefined = the normal floor). */
  refillFloor?: number;
  headStartMs: number;
}

export function abilitiesForLevel(level: number): AbilityKit {
  const has = (l: number) => level >= l;
  return {
    boostCharges: has(6) ? 2 : has(2) ? 1 : 0,
    boostMs: 5000,
    shieldCharges: has(7) ? 2 : has(3) ? 1 : 0,
    freezeCharges: has(4) ? 1 : 0,
    freezeMs: has(8) ? 8000 : 5000,
    calmCharges: has(5) ? 1 : 0,
    calmMs: 10_000,
    refillFloor: has(9) ? 0.5 : undefined,
    headStartMs: has(10) ? 5000 : 0,
  };
}

/** Rewards unlocked by going from `before` to `after` (for the level-up screen). */
export function rewardsBetween(before: number, after: number): LevelReward[] {
  return LEVEL_REWARDS.filter((r) => r.level > before && r.level <= after);
}

/** The next reward still to unlock, if any. */
export function nextReward(level: number): LevelReward | undefined {
  return LEVEL_REWARDS.find((r) => r.level > level);
}

/** True when the kit has at least one ability you tap during a round. */
export function hasActiveAbilities(kit: AbilityKit): boolean {
  return kit.boostCharges + kit.freezeCharges + kit.calmCharges > 0;
}
