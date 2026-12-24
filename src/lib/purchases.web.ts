import type { StoreAnswer } from '@/plus/entitlement';
import type { BuyResult } from './purchases';

/** The web preview has no app store, so nothing can be bought or restored there. */
export async function syncPlus(): Promise<StoreAnswer> {
  return 'unavailable';
}

export async function restorePlus(): Promise<StoreAnswer> {
  return 'unavailable';
}

export async function getPlusPrice(): Promise<string | null> {
  return null;
}

export async function buyPlus(): Promise<BuyResult> {
  return 'unavailable';
}

export function watchPurchases(): () => void {
  return () => {};
}
