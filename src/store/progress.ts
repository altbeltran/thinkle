import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SessionResult } from '@/games/types';
import { applySession, emptyProfile, type Profile, type SessionOutcome } from '@/progression/profile';
import { freeMonsters } from '@/monsters/collection';
import { useHistory } from './history';
import { useStory } from './story';
import { useWorld } from './world';

interface ProgressStore extends Profile {
  /** Saves a finished round. Every mode ends here, so this is also where the village gets paid. */
  recordSession: (result: SessionResult) => SessionOutcome;
  resetProgress: () => void;
}

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...emptyProfile(),
      recordSession: (result) => {
        const { stars } = useStory.getState();
        const before = freeMonsters(stars, get().stats);
        const { profile, outcome } = applySession(pickProfile(get()), result, new Date());
        const free = freeMonsters(stars, profile.stats);
        useHistory.getState().add(profile.history[0], get().history);
        set(profile);
        return {
          ...outcome,
          ...useWorld.getState().earn(result, outcome, free),
          joined: free.filter((id) => !before.includes(id)),
        };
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

export function pickProfile(s: Profile): Profile {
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
