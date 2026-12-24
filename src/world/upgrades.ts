import { isOpen } from './buildings';
import { offer, pay, type Amounts, type Offer, type Wallet } from './resources';
import type { Boosts } from './rewards';

/**
 * Buildings that can be raised besides the castle, and what each level gives.
 * A building never grows past the castle, so there is always one clear thing to build first.
 */
export type UpgradeId = 'academy' | 'mine';
export type Levels = Record<UpgradeId, number>;

interface Step {
  price: Amounts;
  /** The castle level it needs. */
  castle: number;
}

/** The first step is level 2: everyone has level 1 once the building is open. */
const STEPS: Record<UpgradeId, readonly Step[]> = {
  academy: [
    { castle: 2, price: { gold: 60, wood: 60 } },
    { castle: 3, price: { gold: 150, wood: 120, stone: 100 } },
    { castle: 4, price: { gold: 300, wood: 260, stone: 240, crystal: 100 } },
  ],
  mine: [
    { castle: 4, price: { wood: 160, stone: 200 } },
    { castle: 5, price: { gold: 260, wood: 240, stone: 320 } },
  ],
};

/** By level: the share the Academy adds to what a round earns. */
const ACADEMY_MORE = [0, 0.2, 0.4, 0.6];
/** By level: the crystals the Mine adds to every round. */
const MINE_CRYSTALS = [2, 4, 6];

export const UPGRADE_IDS = Object.keys(STEPS) as UpgradeId[];
export const topLevel = (id: UpgradeId) => STEPS[id].length + 1;
export const startLevels = (): Levels => ({ academy: 1, mine: 1 });
export const isUpgradable = (id: string): id is UpgradeId => id in STEPS;

/** What a level of a building does, for its panel. */
export function effectOf(id: UpgradeId, level: number): string {
  if (id === 'mine') return `+${MINE_CRYSTALS[level - 1]} crystals every round`;
  const more = ACADEMY_MORE[level - 1];
  return more ? `Every round earns ${Math.round(more * 100)}% more` : 'Every round earns its usual amount';
}

/** What the village adds to every round right now. */
export function boostsOf(levels: Levels, castle: number): Boosts {
  return {
    more: ACADEMY_MORE[levels.academy - 1] ?? 0,
    crystals: isOpen('mine', castle) ? (MINE_CRYSTALS[levels.mine - 1] ?? 0) : 0,
  };
}

export interface NextUpgrade extends Offer {
  level: number;
  /** The castle level to reach first, or null when the castle is high enough. */
  needsCastle: number | null;
}

/** The next level of a building, or null at the top. */
export function nextUpgrade(id: UpgradeId, levels: Levels, castle: number, wallet: Wallet): NextUpgrade | null {
  const step = STEPS[id][levels[id] - 1];
  if (!step) return null;
  const needsCastle = castle < step.castle ? step.castle : null;
  const cost = offer(wallet, step.price);
  return { ...cost, level: levels[id] + 1, needsCastle, ready: cost.ready && needsCastle === null };
}

type Has = { levels: Levels; castle: number; wallet: Wallet };

/** Pays for and builds the next level. Null when it can't be done, and then nothing changes. */
export function raiseBuilding(id: UpgradeId, v: Has): Pick<Has, 'levels' | 'wallet'> | null {
  const next = isOpen(id, v.castle) ? nextUpgrade(id, v.levels, v.castle, v.wallet) : null;
  const wallet = next?.ready ? pay(v.wallet, next.price) : null;
  return wallet ? { levels: { ...v.levels, [id]: next!.level }, wallet } : null;
}

/** Safe levels from a save or a backup file. */
export function readLevels(from: unknown): Levels {
  const l = from && typeof from === 'object' ? (from as Record<string, unknown>) : {};
  const level = (id: UpgradeId) => {
    const n = l[id];
    return typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(1, Math.floor(n)), topLevel(id)) : 1;
  };
  return { academy: level('academy'), mine: level('mine') };
}
