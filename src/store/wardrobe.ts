import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

import { PLAIN_LOOK, wearable, type Outfit } from '@/student/wardrobe';
import { useHasPlus } from './entitlements';

interface WardrobeStore {
  outfit: Outfit;
  /** The player has picked their student. Asked once: in the welcome, or on World for players from before. */
  chosen: boolean;
  wear: (outfit: Outfit) => void;
  choose: () => void;
}

export const useWardrobe = create<WardrobeStore>()(
  persist(
    (set) => ({
      outfit: PLAIN_LOOK,
      chosen: false,
      wear: (outfit) => set({ outfit }),
      choose: () => set({ chosen: true }),
    }),
    {
      name: 'thinkle.wardrobe',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ outfit: s.outfit, chosen: s.chosen }),
    },
  ),
);

/** How the player's student looks right now. Plus pieces are only shown while the player has Plus. */
export function useOutfit(): Outfit {
  const plus = useHasPlus();
  return useWardrobe(useShallow((s) => wearable(s.outfit, plus)));
}
