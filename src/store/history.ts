import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addToArchive, pack, seedArchive, unpack, type PackedEntry } from '@/progression/archive';
import type { HistoryEntry } from '@/progression/profile';

interface HistoryStore {
  /** Every round, newest first, up to ARCHIVE_LIMIT. */
  rounds: HistoryEntry[];
  /** `before` is the short history from before this round, used only to start an empty archive. */
  add: (entry: HistoryEntry, before: readonly HistoryEntry[]) => void;
  resetHistory: () => void;
}

export const useHistory = create<HistoryStore>()(
  persist(
    (set) => ({
      rounds: [],
      add: (entry, before) => set((s) => ({ rounds: addToArchive(seedArchive(s.rounds, before), entry) })),
      resetHistory: () => set({ rounds: [] }),
    }),
    {
      name: 'thinkle.history',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ packed: s.rounds.map(pack) }),
      merge: (saved, current) => {
        const packed = (saved as { packed?: PackedEntry[] } | undefined)?.packed ?? [];
        return { ...current, rounds: packed.map(unpack).filter((e) => e !== null) };
      },
    },
  ),
);
