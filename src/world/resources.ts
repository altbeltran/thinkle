/** What the village is built from. Each brain skill earns its own, so every kind of game matters. */
export type ResourceId = 'gold' | 'wood' | 'stone' | 'crystal';

export const RESOURCES: readonly { id: ResourceId; name: string }[] = [
  { id: 'gold', name: 'Gold' },
  { id: 'wood', name: 'Wood' },
  { id: 'stone', name: 'Stone' },
  { id: 'crystal', name: 'Crystals' },
];
export const RESOURCE_IDS = RESOURCES.map((r) => r.id);

/** An amount of every resource. Always whole numbers, never below zero. */
export type Wallet = Record<ResourceId, number>;
/** An amount of some resources: a price or a reward. */
export type Amounts = Partial<Wallet>;

/** More than anyone could need, so a damaged save can't break the layout. */
export const MAX_HELD = 999_999;

export const emptyWallet = (): Wallet => ({ gold: 0, wood: 0, stone: 0, crystal: 0 });

const whole = (n: unknown) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(0, Math.floor(n)), MAX_HELD) : 0;

/**
 * An amount short enough for the top of the village: 1,250 stays as it is, 12,500 becomes 12.5k and
 * 125,000 becomes 125k. `tight` starts at a thousand: 1.2k, 12k, 125k. Rounds down, so it never
 * promises more than there is.
 */
export function shortAmount(n: number, tight = false): string {
  if (n < (tight ? 1_000 : 10_000)) return n.toLocaleString('en-US');
  const whole = n >= (tight ? 10_000 : 100_000);
  return `${whole ? Math.floor(n / 1000) : Math.floor(n / 100) / 10}k`;
}

/** A safe wallet from anything: a save file, a backup, or nothing at all. */
export function readWallet(from: unknown): Wallet {
  const w = from && typeof from === 'object' ? (from as Record<string, unknown>) : {};
  return Object.fromEntries(RESOURCE_IDS.map((id) => [id, whole(w[id])])) as Wallet;
}

export function addTo(wallet: Wallet, amounts: Amounts): Wallet {
  return Object.fromEntries(
    RESOURCE_IDS.map((id) => [id, Math.min(wallet[id] + whole(amounts[id]), MAX_HELD)]),
  ) as Wallet;
}

/** What is still needed to pay a price. Empty when it can be paid. */
export function missingFor(wallet: Wallet, price: Amounts): Amounts {
  const missing: Amounts = {};
  for (const id of RESOURCE_IDS) {
    const short = whole(price[id]) - wallet[id];
    if (short > 0) missing[id] = short;
  }
  return missing;
}

/** The wallet after paying, or null when it isn't enough. Nothing is ever paid in part. */
export function pay(wallet: Wallet, price: Amounts): Wallet | null {
  if (Object.keys(missingFor(wallet, price)).length > 0) return null;
  return Object.fromEntries(RESOURCE_IDS.map((id) => [id, wallet[id] - whole(price[id])])) as Wallet;
}

/** A price next to what someone has: what is missing, and whether it can be paid now. */
export interface Offer {
  price: Amounts;
  /** Still needed. Empty when it can be paid now. */
  missing: Amounts;
  ready: boolean;
}

export function offer(wallet: Wallet, price: Amounts): Offer {
  const missing = missingFor(wallet, price);
  return { price, missing, ready: Object.keys(missing).length === 0 };
}

/** The resource with the largest gap, or null when nothing is missing. */
export function mostMissing(missing: Amounts): ResourceId | null {
  return listed(missing).sort((a, b) => b.amount - a.amount)[0]?.id ?? null;
}

/** The resources in a price or reward that aren't zero, in a fixed order. */
export function listed(amounts: Amounts): { id: ResourceId; name: string; amount: number }[] {
  return RESOURCES.map((r) => ({ ...r, amount: whole(amounts[r.id]) })).filter((r) => r.amount > 0);
}

/** "18 Gold and 15 Wood", for screen readers. */
export function inWords(amounts: Amounts): string {
  const parts = listed(amounts).map((r) => `${r.amount} ${r.name}`);
  return parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}
