import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { DuelResultKind } from '@/duel/rules';

interface DuelState {
  /** Wins, losses and draws per rival id. */
  wins: Record<string, number>;
  losses: Record<string, number>;
  draws: Record<string, number>;
}

interface DuelStore extends DuelState {
  recordDuel: (rivalId: string, result: DuelResultKind) => void;
  resetDuels: () => void;
}

const empty = (): DuelState => ({ wins: {}, losses: {}, draws: {} });
const bump = (m: Record<string, number>, id: string) => ({ ...m, [id]: (m[id] ?? 0) + 1 });

export const useDuel = create<DuelStore>()(
  persist(
    (set) => ({
      ...empty(),
      recordDuel: (rivalId, result) =>
        set((s) =>
          result === 'win'
            ? { wins: bump(s.wins, rivalId) }
            : result === 'lose'
              ? { losses: bump(s.losses, rivalId) }
              : { draws: bump(s.draws, rivalId) },
        ),
      resetDuels: () => set(empty()),
    }),
    {
      name: 'thinkle.duel',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ wins: s.wins, losses: s.losses, draws: s.draws }),
      merge: (persisted, current) => ({ ...current, ...empty(), ...(persisted as Partial<DuelState>) }),
    },
  ),
);
