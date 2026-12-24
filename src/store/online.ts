import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { randomName, type NameParts } from '@/match/names';
import type { RatingMsg } from '@/match/protocol';

interface OnlineStore {
  /** Null until the player chooses to play online. Turning it off clears everything here but the MMR. */
  name: NameParts | null;
  /** The server's pass for getting back into a room. Worthless once the room closes. */
  token: string | null;
  /** The last match that earned XP, so reconnecting never counts one twice. */
  lastMatchId: string | null;
  /** Your MMR on the card the server sealed. Null before the first connection. The server ignores a changed card. */
  rating: RatingMsg | null;
  turnOn: () => void;
  turnOff: () => void;
  newName: () => void;
  setToken: (token: string) => void;
  setLastMatch: (id: string) => void;
  setRating: (rating: RatingMsg) => void;
}

const NOTHING = { name: null, token: null, lastMatchId: null };

/** Kept out of backup files: it belongs to this phone, not to the player's progress. */
export const useOnline = create<OnlineStore>()(
  persist(
    (set) => ({
      ...NOTHING,
      rating: null,
      turnOn: () => set({ name: randomName(Math.random) }),
      turnOff: () => set(NOTHING),
      newName: () => set({ name: randomName(Math.random) }),
      setToken: (token) => set({ token }),
      setLastMatch: (lastMatchId) => set({ lastMatchId }),
      setRating: (rating) => set({ rating }),
    }),
    {
      name: 'thinkle.online',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ name, token, lastMatchId, rating }) => ({ name, token, lastMatchId, rating }),
    },
  ),
);
