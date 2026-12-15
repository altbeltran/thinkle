import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Difficulty, GameMode } from '@/games/types';

export interface Settings {
  soundOn: boolean;
  hapticsOn: boolean;
  /** Reduce motion even when the device setting is off. */
  reduceMotion: boolean;
  /** Adds a shape to every color so color is never the only cue. */
  colorHelper: boolean;
  showStreaks: boolean;
  defaultMode: GameMode;
  defaultDifficulty: Difficulty;
  onboarded: boolean;
}

interface SettingsStore extends Settings {
  update: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
}

export const DEFAULT_SETTINGS: Settings = {
  soundOn: true,
  hapticsOn: true,
  reduceMotion: false,
  colorHelper: false,
  showStreaks: true,
  defaultMode: 'timed60',
  defaultDifficulty: 'easy',
  onboarded: false,
};

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
      resetSettings: () => set({ ...DEFAULT_SETTINGS, onboarded: true }),
    }),
    {
      // Storage key kept from the app's earlier name so saved progress carries over.
      name: 'mindrush.settings',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ update: _u, resetSettings: _r, ...rest }) => rest,
    },
  ),
);
