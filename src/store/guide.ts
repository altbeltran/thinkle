import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { firstStep, type GuideStep, type TipId } from '@/guide/guide';

interface GuideStore {
  /** The opening film was seen or skipped. Players from before the film see it once too. */
  sawFilm: boolean;
  step: GuideStep;
  /** Tabs that still have something to say on the first visit. Empty for players from before the guide. */
  tips: TipId[];
  openingDone: () => void;
  /** The welcome is over: start showing someone around. */
  start: (castle: number) => void;
  goTo: (step: GuideStep) => void;
  tipSeen: (id: TipId) => void;
}

export const useGuide = create<GuideStore>()(
  persist(
    (set, get) => ({
      sawFilm: false,
      step: 'done',
      tips: [],
      openingDone: () => set({ sawFilm: true }),
      start: (castle) => set({ step: firstStep(castle), tips: ['games', 'monsters', 'arena', 'progress'] }),
      goTo: (step) => set({ step }),
      tipSeen: (id) => set({ tips: get().tips.filter((t) => t !== id) }),
    }),
    {
      name: 'thinkle.guide',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ sawFilm: s.sawFilm, step: s.step, tips: s.tips }),
    },
  ),
);
