import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { alreadyOpened, type Access } from '@/plus/access';
import { NOT_OWNED, applyStoreAnswer, hasPlus, type Ownership, type StoreAnswer } from '@/plus/entitlement';
import type { StarMap } from '@/story/rules';

/**
 * Test builds shared with friends can't buy anything, so their EAS profile sets this
 * to open Plus for everyone. The production profile must never set it (there's a test).
 */
export const PLUS_OPEN_BUILD = process.env.EXPO_PUBLIC_PLUS_OPEN === '1';

interface EntitlementState extends Ownership {
  keptLands: string[];
  keptRivals: string[];
  /** True once we've looked at what this player had opened before Plus existed. */
  keptChecked: boolean;
}

interface EntitlementStore extends EntitlementState {
  applyAnswer: (answer: StoreAnswer) => void;
  /** Runs once, on the first launch of a version with Plus. */
  keepWhatWasOpen: (stars: StarMap, wins: Record<string, number>) => void;
  /** Development only: try Plus without a store. */
  setPreview: (on: boolean) => void;
}

/**
 * Kept apart from progress on purpose: "Reset progress" and backup files never touch it,
 * so nobody can lose Plus by starting over, or get it from a file.
 */
export const useEntitlements = create<EntitlementStore>()(
  persist(
    (set) => ({
      ...NOT_OWNED,
      keptLands: [],
      keptRivals: [],
      keptChecked: false,
      applyAnswer: (answer) => set((s) => applyStoreAnswer(pickOwnership(s), answer, Date.now())),
      keepWhatWasOpen: (stars, wins) =>
        set((s) => (s.keptChecked ? s : { ...alreadyOpened(stars, wins), keptChecked: true })),
      setPreview: (on) => {
        if (__DEV__) set(on ? { ...NOT_OWNED, owned: true, source: 'preview' } : NOT_OWNED);
      },
    }),
    {
      name: 'thinkle.entitlements',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        ...pickOwnership(s),
        keptLands: s.keptLands,
        keptRivals: s.keptRivals,
        keptChecked: s.keptChecked,
      }),
    },
  ),
);

function pickOwnership(s: Ownership): Ownership {
  return {
    owned: s.owned,
    source: s.source,
    pending: s.pending,
    lastCheckedAt: s.lastCheckedAt,
    missingSince: s.missingSince,
  };
}

const BUILD = { dev: __DEV__, openBuild: PLUS_OPEN_BUILD };

export function useHasPlus(): boolean {
  return useEntitlements((s) => hasPlus(s, BUILD));
}

/** Everything the lock checks need, for screens. */
export function useAccess(): Access {
  const plus = useHasPlus();
  const keptLands = useEntitlements((s) => s.keptLands);
  const keptRivals = useEntitlements((s) => s.keptRivals);
  return useMemo(() => ({ plus, keptLands, keptRivals }), [plus, keptLands, keptRivals]);
}
