import { isOpen } from './buildings';
import { addTo, pay, type ResourceId, type Wallet } from './resources';

/** The Market swaps two of anything for one of anything else. The rate never changes. */
export const MARKET_RATE = 2;
/** How much can be asked for at a time. */
export const MARKET_AMOUNTS = [10, 25, 50] as const;

type Has = { castle: number; wallet: Wallet };

/** Gives `get` of one resource for twice as much of another. Null when it can't be done. */
export function swap(from: ResourceId, to: ResourceId, get: number, v: Has): Pick<Has, 'wallet'> | null {
  if (!isOpen('market', v.castle) || from === to || !(MARKET_AMOUNTS as readonly number[]).includes(get)) return null;
  const paid = pay(v.wallet, { [from]: get * MARKET_RATE });
  return paid && { wallet: addTo(paid, { [to]: get }) };
}
