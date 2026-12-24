/* eslint-disable @typescript-eslint/no-require-imports -- each test loads a fresh copy of the store code */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

/** A stand-in for the app store, so every answer it can give is tested without real money. */
const mockStore = {
  connects: true,
  purchases: [] as object[],
  onRequest: () => {},
  updated: (_p: object) => {},
  error: (_e: object) => {},
  finished: [] as object[],
  finishFails: false,
};
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-iap', () => ({
  initConnection: async () => {
    if (!mockStore.connects) throw new Error('Cannot find native module');
    return true;
  },
  purchaseUpdatedListener: (f: (p: object) => void) => {
    mockStore.updated = f;
  },
  purchaseErrorListener: (f: (e: object) => void) => {
    mockStore.error = f;
  },
  getAvailablePurchases: async () => mockStore.purchases,
  restorePurchases: async () => {},
  fetchProducts: async () => [{ id: 'thinkle_plus', displayPrice: '₱199.00' }],
  requestPurchase: async () => mockStore.onRequest(),
  finishTransaction: async ({ purchase }: { purchase: object }) => {
    if (mockStore.finishFails) throw new Error('offline');
    mockStore.finished.push(purchase);
  },
}));

const bought = { productId: 'thinkle_plus', purchaseState: 'purchased', isAcknowledgedAndroid: false };

function load() {
  jest.resetModules();
  const lib = require('@/lib/purchases') as typeof import('@/lib/purchases');
  const { useEntitlements } = require('@/store/entitlements') as typeof import('@/store/entitlements');
  return { ...lib, state: () => useEntitlements.getState() };
}

describe('talking to the store', () => {
  beforeEach(() => {
    Object.assign(mockStore, { connects: true, purchases: [], onRequest: () => {}, finished: [], finishFails: false });
  });

  it('buys: opens Plus, then confirms delivery so the store does not refund it', async () => {
    const s = load();
    mockStore.onRequest = () => mockStore.updated(bought);
    expect(await s.buyPlus()).toBe('owned');
    expect(s.state()).toMatchObject({ owned: true, source: 'store' });
    await Promise.resolve();
    expect(mockStore.finished).toEqual([bought]);
  });

  it('confirms on the next launch if the first try failed', async () => {
    const s = load();
    mockStore.finishFails = true;
    mockStore.onRequest = () => mockStore.updated(bought);
    await s.buyPlus();
    expect(s.state().owned).toBe(true);
    mockStore.finishFails = false;
    mockStore.purchases = [bought];
    expect(await s.syncPlus()).toBe('owned');
    expect(mockStore.finished).toEqual([bought]);
  });

  it('gives nothing for a cancelled, failed or pending payment', async () => {
    const s = load();
    mockStore.onRequest = () => mockStore.error({ code: 'user-cancelled' });
    expect(await s.buyPlus()).toBe('cancelled');
    mockStore.onRequest = () => mockStore.error({ code: 'network-error' });
    expect(await s.buyPlus()).toBe('failed');
    mockStore.onRequest = () => mockStore.updated({ ...bought, purchaseState: 'pending' });
    expect(await s.buyPlus()).toBe('pending');
    expect(s.state()).toMatchObject({ owned: false, pending: true });
    expect(mockStore.finished).toEqual([]);
  });

  it('opens Plus when a rejected request says it is already owned', async () => {
    const s = load();
    mockStore.purchases = [bought];
    mockStore.onRequest = () => {
      throw Object.assign(new Error('owned'), { code: 'already-owned' });
    };
    expect(await s.buyPlus()).toBe('owned');
    expect(s.state().owned).toBe(true);
  });

  it('restores an old purchase, and says when there is none', async () => {
    const s = load();
    expect(await s.restorePlus()).toBe('none');
    mockStore.purchases = [{ ...bought, isAcknowledgedAndroid: true }];
    expect(await s.restorePlus()).toBe('owned');
    expect(s.state().owned).toBe(true);
    expect(mockStore.finished).toEqual([]);
  });

  it('shows the price the store gives', async () => {
    expect(await load().getPlusPrice()).toBe('₱199.00');
  });

  it('stays calm with no store (Expo Go), and keeps Plus for someone who has it', async () => {
    const s = load();
    s.state().applyAnswer('owned');
    mockStore.connects = false;
    expect(await s.syncPlus()).toBe('unavailable');
    expect(await s.buyPlus()).toBe('unavailable');
    expect(await s.getPlusPrice()).toBeNull();
    expect(s.state().owned).toBe(true);
  });
});
