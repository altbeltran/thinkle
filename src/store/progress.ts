import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SessionResult } from '@/games/types';
import { applySession, emptyProfile, type Profile, type SessionOutcome } from '@/progression/profile';

interface ProgressStore extends Profile {
  recordSession: (result: SessionResult) => SessionOutcome;
  resetProgress: () => void;
}

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...emptyProfile(),
      recordSession: (result) => {
        const { profile, outcome } = applySession(pickProfile(get()), result, new Date());
        set(profile);
        return outcome;
      },
      resetProgress: () => set(emptyProfile()),
    }),
    {
      // Storage key kept from the app's earlier name so saved progress carries over.
      name: 'mindrush.progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => pickProfile(s),
      // Fill in any fields added in later versions so old saves keep working.
      merge: (persisted, current) => ({ ...current, ...emptyProfile(), ...(persisted as Partial<Profile>) }),
    },
  ),
);

function pickProfile(s: Profile): Profile {
  return {
    xp: s.xp,
    totalGames: s.totalGames,
    practiceGames: s.practiceGames,
    workoutsCompleted: s.workoutsCompleted,
    challengesCompleted: s.challengesCompleted,
    stats: s.stats,
    history: s.history,
    unlocked: s.unlocked,
    streak: s.streak,
    daily: s.daily,
    dailyXp: s.dailyXp,
  };
}
