import { nextCastle } from './castle';
import { mostMissing, type ResourceId, type Wallet } from './resources';
import { UPGRADE_IDS, nextUpgrade, type Levels, type UpgradeId } from './upgrades';

export interface Goal {
  for: 'castle' | UpgradeId;
  /** The resource it lacks most. */
  need: ResourceId;
}

/** What is still being saved up for: the castle first, and then the other buildings. Null when something can be built now. */
export function goalOf(v: { castle: number; wallet: Wallet; levels: Levels }): Goal | null {
  const next = nextCastle(v.castle, v.wallet);
  if (next) {
    const need = mostMissing(next.missing);
    return need && { for: 'castle', need };
  }
  for (const id of UPGRADE_IDS) {
    const need = mostMissing(nextUpgrade(id, v.levels, v.castle, v.wallet)?.missing ?? {});
    if (need) return { for: id, need };
  }
  return null;
}
