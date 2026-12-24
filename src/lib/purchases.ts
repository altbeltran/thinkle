import type * as Iap from 'expo-iap';
import { AppState } from 'react-native';

import { PLUS_PRODUCT_ID, readPurchases, type StoreAnswer } from '@/plus/entitlement';
import { useEntitlements } from '@/store/entitlements';

/**
 * The only file that talks to Google Play or the App Store. No server and no account:
 * the store itself remembers who bought Plus, and we ask it on launch.
 *
 * expo-iap needs a development or store build. In Expo Go its native part is missing, so
 * every call here fails softly to "unavailable" instead of crashing.
 */

export type BuyResult = 'owned' | 'pending' | 'cancelled' | 'failed' | 'unavailable';

type Store = typeof Iap;

let connection: Promise<Store | null> | null = null;
let listening = false;
/** The Buy tap waiting for the store's answer, if there is one. */
let waiting: ((result: BuyResult) => void) | null = null;
let giveUp: ReturnType<typeof setTimeout> | undefined;

/** Safety net: stop waiting if the store never answers. A late answer still unlocks Plus. */
const BUY_TIMEOUT_MS = 5 * 60 * 1000;

function answerBuyer(result: BuyResult) {
  clearTimeout(giveUp);
  waiting?.(result);
  waiting = null;
}

async function openStore(): Promise<Store | null> {
  try {
    // Loaded here, not at the top, so a build without the native part can't crash on start.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const iap = require('expo-iap') as Store;
    if (!(await iap.initConnection())) return null;
    if (!listening) {
      listening = true;
      iap.purchaseUpdatedListener((purchase) => void receive(iap, purchase));
      iap.purchaseErrorListener((error) => void explain(error.code ?? 'unknown'));
    }
    return iap;
  } catch {
    return null;
  }
}

async function connect(): Promise<Store | null> {
  connection ??= openStore();
  const store = await connection;
  if (!store) connection = null; // try again next time
  return store;
}

/** Unlocks first, then tells the store it was delivered. Unconfirmed purchases are refunded after 3 days. */
async function receive(iap: Store, purchase: Iap.Purchase) {
  if (purchase.productId !== PLUS_PRODUCT_ID) return;
  const answer = readPurchases([purchase]);
  if (answer !== 'owned') {
    if (answer === 'pending') useEntitlements.getState().applyAnswer('pending');
    answerBuyer(answer === 'pending' ? 'pending' : 'failed');
    return;
  }
  useEntitlements.getState().applyAnswer('owned');
  answerBuyer('owned');
  await confirm(iap, purchase);
}

async function confirm(iap: Store, purchase: Iap.Purchase) {
  try {
    await iap.finishTransaction({ purchase, isConsumable: false });
  } catch {
    // The next launch finds it unconfirmed and tries again.
  }
}

async function explain(code: string) {
  if (code === 'user-cancelled') return answerBuyer('cancelled');
  if (code === 'pending' || code === 'deferred-payment') {
    useEntitlements.getState().applyAnswer('pending');
    return answerBuyer('pending');
  }
  if (code === 'already-owned') {
    return answerBuyer((await syncPlus()) === 'owned' ? 'owned' : 'failed');
  }
  answerBuyer('failed');
}

/** Asks the store what this account owns, and saves the answer. */
export async function syncPlus(): Promise<StoreAnswer> {
  const iap = await connect();
  if (!iap) return 'unavailable';
  try {
    const purchases = await iap.getAvailablePurchases();
    const answer = readPurchases(purchases);
    useEntitlements.getState().applyAnswer(answer);
    for (const p of purchases) {
      const unconfirmed = 'isAcknowledgedAndroid' in p && p.isAcknowledgedAndroid === false;
      if (p.productId === PLUS_PRODUCT_ID && p.purchaseState === 'purchased' && unconfirmed) await confirm(iap, p);
    }
    return answer;
  } catch {
    connection = null;
    return 'unavailable';
  }
}

/** For the Restore button: asks the store to refresh first, which may show its own sign-in. */
export async function restorePlus(): Promise<StoreAnswer> {
  const iap = await connect();
  if (!iap) return 'unavailable';
  try {
    await iap.restorePurchases();
  } catch {
    // Still worth reading what the store already knows.
  }
  return syncPlus();
}

/** The price exactly as the store writes it, in the buyer's own currency. Null if it can't be bought here. */
export async function getPlusPrice(): Promise<string | null> {
  const iap = await connect();
  if (!iap) return null;
  try {
    const products = await iap.fetchProducts({ skus: [PLUS_PRODUCT_ID], type: 'in-app' });
    return products?.find((p) => p.id === PLUS_PRODUCT_ID)?.displayPrice ?? null;
  } catch {
    connection = null;
    return null;
  }
}

export async function buyPlus(): Promise<BuyResult> {
  const iap = await connect();
  if (!iap) return 'unavailable';
  answerBuyer('cancelled'); // an older tap that never finished
  const result = new Promise<BuyResult>((resolve) => {
    waiting = resolve;
    giveUp = setTimeout(() => answerBuyer('failed'), BUY_TIMEOUT_MS);
  });
  // The answer arrives through the listeners above; this only opens the store's own sheet.
  iap
    .requestPurchase({
      request: { apple: { sku: PLUS_PRODUCT_ID }, google: { skus: [PLUS_PRODUCT_ID] } },
      type: 'in-app',
    })
    .catch((e: unknown) => {
      const code = e && typeof e === 'object' && 'code' in e ? String(e.code) : 'unknown';
      void explain(code);
    });
  return result;
}

/** Checks on launch and whenever the app comes back to the front. Returns a cleanup function. */
export function watchPurchases(): () => void {
  void syncPlus();
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void syncPlus();
  });
  return () => sub.remove();
}
