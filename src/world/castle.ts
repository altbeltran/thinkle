import { openedBy, type BuildingDef } from './buildings';
import { offer, pay, type Amounts, type Offer, type Wallet } from './resources';

/**
 * The castle leads the village: raising it clears the Brain Fog from the next islands.
 * There is no waiting. Once you can pay for it, it is built.
 */

/** The price of raising the castle to each level. Level 1 is where everyone starts. */
const PRICES: Record<number, Amounts> = {
  2: { gold: 40, wood: 30 },
  3: { gold: 120, wood: 90, stone: 60 },
  4: { gold: 260, wood: 220, stone: 180, crystal: 60 },
  5: { gold: 500, wood: 420, stone: 380, crystal: 150 },
};
export const TOP_CASTLE = 5;

export interface NextCastle extends Offer {
  level: number;
  opens: BuildingDef[];
}

/** The next castle level, or null at the top. */
export function nextCastle(castle: number, wallet: Wallet): NextCastle | null {
  const level = castle + 1;
  const price = PRICES[level];
  if (!price) return null;
  return { level, opens: openedBy(level), ...offer(wallet, price) };
}

/** Pays for and builds the next level. Null when it can't be done, and then nothing changes. */
export function raiseCastle(castle: number, wallet: Wallet): { castle: number; wallet: Wallet } | null {
  const next = nextCastle(castle, wallet);
  const left = next && pay(wallet, next.price);
  return left ? { castle: next.level, wallet: left } : null;
}
