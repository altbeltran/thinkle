import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { StarMap } from '@/story/rules';

interface StoryState {
  /** Best stars per level id. */
  stars: StarMap;
  /** Chapters whose opening story has been shown. */
  seenIntro: Record<string, boolean>;
}

interface StoryStore extends StoryState {
  /** Keeps the best result: replaying never lowers stars. */
  recordLevel: (levelId: string, stars: number) => void;
  markIntroSeen: (chapterId: string) => void;
  resetStory: () => void;
}

const empty = (): StoryState => ({ stars: {}, seenIntro: {} });

export const useStory = create<StoryStore>()(
  persist(
    (set) => ({
      ...empty(),
      recordLevel: (levelId, stars) =>
        set((s) => ({ stars: { ...s.stars, [levelId]: Math.max(s.stars[levelId] ?? 0, stars) } })),
      markIntroSeen: (chapterId) => set((s) => ({ seenIntro: { ...s.seenIntro, [chapterId]: true } })),
      resetStory: () => set(empty()),
    }),
    {
      name: 'thinkle.story',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ stars: s.stars, seenIntro: s.seenIntro }),
      merge: (persisted, current) => ({ ...current, ...empty(), ...(persisted as Partial<StoryState>) }),
    },
  ),
);
