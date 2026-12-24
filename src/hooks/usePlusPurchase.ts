import { useCallback, useEffect, useRef, useState } from 'react';

import { buyPlus, getPlusPrice, restorePlus, type BuyResult } from '@/lib/purchases';
import type { StoreAnswer } from '@/plus/entitlement';

const BUY_MESSAGES: Record<BuyResult, string | null> = {
  owned: null, // the page itself changes
  cancelled: null, // they know; nothing to say
  pending: 'Your payment is on its way. Plus opens by itself once the store confirms it.',
  failed: 'That didn’t go through, and you haven’t been given Plus. Please try again in a moment.',
  unavailable: 'The store can’t be reached right now. Please check your internet and try again.',
};

const RESTORE_MESSAGES: Record<StoreAnswer, string> = {
  owned: 'Plus is back. Welcome home!',
  pending: 'Your payment is still being confirmed by the store.',
  none: 'No Plus purchase was found on this store account. If you bought it with another account, sign in to that one first.',
  unavailable: 'The store can’t be reached right now. Please check your internet and try again.',
};

export function usePlusPurchase({ wantPrice = false }: { wantPrice?: boolean } = {}) {
  /** undefined = still asking, null = can't be bought here right now. */
  const [price, setPrice] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (wantPrice) void getPlusPrice().then((p) => alive.current && setPrice(p));
    return () => {
      alive.current = false;
    };
  }, [wantPrice]);

  const retryPrice = useCallback(async () => {
    setPrice(undefined);
    const p = await getPlusPrice();
    if (alive.current) setPrice(p);
  }, []);

  const buy = useCallback(async () => {
    setBusy('buy');
    setMessage(null);
    const result = await buyPlus();
    if (!alive.current) return;
    setBusy(null);
    setMessage(BUY_MESSAGES[result]);
  }, []);

  const restore = useCallback(async () => {
    setBusy('restore');
    setMessage(null);
    const answer = await restorePlus();
    if (!alive.current) return;
    setBusy(null);
    setMessage(RESTORE_MESSAGES[answer]);
  }, []);

  return { price, busy, message, buy, restore, retryPrice };
}
