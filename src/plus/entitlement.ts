/**
 * Decides whether this device owns Thinkle Plus. Pure, so every case is tested.
 *
 * The rule that matters most: never lock out someone who paid. A store that can't
 * be reached changes nothing, and Plus is only removed after the store has said
 * "not owned" more than once, at least a day apart (a refund, for example).
 */
export const PLUS_PRODUCT_ID = 'thinkle_plus';
export const REMOVE_AFTER_MS = 24 * 60 * 60 * 1000;

/** What the store said when we asked. */
export type StoreAnswer = 'owned' | 'pending' | 'none' | 'unavailable';

export interface Ownership {
  owned: boolean;
  /** `preview` is a development-only switch and never counts in a release build. */
  source: 'store' | 'preview' | null;
  /** Paid for at a counter or awaiting approval: the store hasn't confirmed the money yet. */
  pending: boolean;
  lastCheckedAt: number | null;
  /** When the store first said an owned Plus is missing. */
  missingSince: number | null;
}

export const NOT_OWNED: Ownership = {
  owned: false,
  source: null,
  pending: false,
  lastCheckedAt: null,
  missingSince: null,
};

/** Reads the store's purchase list. Only a completed payment counts as owned. */
export function readPurchases(purchases: readonly { productId: string; purchaseState: string }[]): StoreAnswer {
  const mine = purchases.filter((p) => p.productId === PLUS_PRODUCT_ID);
  if (mine.some((p) => p.purchaseState === 'purchased')) return 'owned';
  if (mine.some((p) => p.purchaseState === 'pending')) return 'pending';
  return 'none';
}

export function applyStoreAnswer(was: Ownership, answer: StoreAnswer, now: number): Ownership {
  switch (answer) {
    case 'unavailable':
      return was;
    case 'owned':
      return { owned: true, source: 'store', pending: false, lastCheckedAt: now, missingSince: null };
    case 'pending':
    case 'none': {
      const pending = answer === 'pending';
      if (!was.owned || was.source !== 'store') return { ...was, pending, lastCheckedAt: now };
      const missingSince = was.missingSince ?? now;
      if (now - missingSince >= REMOVE_AFTER_MS) return { ...NOT_OWNED, pending, lastCheckedAt: now };
      return { ...was, pending, lastCheckedAt: now, missingSince };
    }
  }
}

/** `dev` and `openBuild` come from the build, never from saved data. */
export function hasPlus(
  o: Pick<Ownership, 'owned' | 'source'>,
  { dev, openBuild }: { dev: boolean; openBuild: boolean },
) {
  if (openBuild) return true;
  return o.owned && (o.source === 'store' || (dev && o.source === 'preview'));
}
