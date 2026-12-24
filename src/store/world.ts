import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SessionResult } from '@/games/types';
import { dateKey } from '@/progression/daily';
import type { MonsterId } from '@/monsters/catalog';
import { rarityOf } from '@/monsters/collection';
import { grow, playTogether, wear, type Look } from '@/monsters/friends';
import type { Profile, SessionOutcome } from '@/progression/profile';
import { raiseCastle } from '@/world/castle';
import { study, type ResearchId } from '@/world/lab';
import type { SpotId } from '@/world/map';
import { swap } from '@/world/market';
import { QUESTS_FROM_CASTLE, collectQuest, dealQuests, swapQuest, trackQuests } from '@/world/quests';
import { addTo, type Amounts, type ResourceId } from '@/world/resources';
import { rewardFor, startingWallet } from '@/world/rewards';
import { boostsOf, raiseBuilding, type UpgradeId } from '@/world/upgrades';
import { emptyVillage, pickVillage, readVillage, type Village } from '@/world/village';
import { makeDecoration, place, putAway, type DecorationId } from '@/world/workshop';

/** What a finished round did for the village. */
export interface VillageGain {
  earned: Amounts;
  /** Quests this round finished. Their rewards wait on the quest board. */
  questsFinished: number;
  /** Creatures who are now a good enough friend to grow. */
  closer: MonsterId[];
}

/** Everything that can fail says so with false, and then nothing has changed. */
interface WorldStore extends Village {
  /** Starts the village. Does nothing once it exists. */
  found: (stats: Profile['stats']) => void;
  /** Pays a finished round, counts it towards quests and friendships, and says what it did. */
  earn: (result: SessionResult, outcome: SessionOutcome, free: readonly MonsterId[]) => VillageGain;
  /** Raises the castle one level. */
  raise: () => boolean;
  /** Raises another building one level. */
  upgrade: (id: UpgradeId) => boolean;
  study: (id: ResearchId, playerLevel: number) => boolean;
  make: (id: DecorationId) => boolean;
  place: (id: DecorationId, spot: SpotId) => boolean;
  putAway: (id: DecorationId) => void;
  swap: (from: ResourceId, to: ResourceId, get: number) => boolean;
  /** Gives out today's quests, if the board is open and there is room. */
  visit: (now: Date) => void;
  /** Collects a finished quest and says what it gave, or null. */
  collect: (slot: number) => Amounts | null;
  swapQuest: (slot: number) => boolean;
  grow: (id: MonsterId) => boolean;
  wear: (id: MonsterId, look: Look) => boolean;
  /** Chooses who walks beside the student. Null = nobody. */
  walkWith: (id: MonsterId | null) => void;
  resetWorld: () => void;
}

export const useWorld = create<WorldStore>()(
  persist(
    (set, get) => {
      /** Saves a change if the rules allowed it. */
      const apply = (change: Partial<Village> | null) => {
        if (change) set(change);
        return change !== null;
      };
      return {
        ...emptyVillage(),
        found: (stats) => {
          if (!get().founded) set({ founded: true, wallet: addTo(get().wallet, startingWallet(stats)) });
        },
        earn: (result, outcome, free) => {
          if (result.finishedAt === get().lastRoundAt) return { earned: {}, questsFinished: 0, closer: [] };
          get().visit(new Date(result.finishedAt));
          const { wallet, levels, castle, quests, monsters } = get();
          const earned = rewardFor(result, outcome, boostsOf(levels, castle));
          const { board, finished } = trackQuests(quests, result);
          const { friends, closer } = playTogether(monsters, free, result);
          set({ wallet: addTo(wallet, earned), lastRoundAt: result.finishedAt, quests: board, monsters: friends });
          return { earned, questsFinished: finished, closer };
        },
        raise: () => apply(raiseCastle(get().castle, get().wallet)),
        upgrade: (id) => apply(raiseBuilding(id, get())),
        study: (id, playerLevel) => apply(study(id, playerLevel, get())),
        make: (id) => apply(makeDecoration(id, get())),
        place: (id, spot) => {
          const placed = place(id, spot, get().made, get().placed);
          return apply(placed && { placed });
        },
        putAway: (id) => set({ placed: putAway(id, get().placed) }),
        swap: (from, to, amount) => apply(swap(from, to, amount, get())),
        visit: (now) => {
          const { castle, quests } = get();
          if (castle < QUESTS_FROM_CASTLE) return;
          const dealt = dealQuests(quests, dateKey(now));
          if (dealt !== quests) set({ quests: dealt });
        },
        collect: (slot) => {
          const done = collectQuest(get().quests, slot);
          if (!done) return null;
          set({ quests: done.board, wallet: addTo(get().wallet, done.reward) });
          return done.reward;
        },
        swapQuest: (slot) => {
          const quests = swapQuest(get().quests, slot);
          return apply(quests && { quests });
        },
        grow: (id) => apply(grow(id, rarityOf(id), get())),
        wear: (id, look) => {
          const monsters = wear(id, look, get().monsters);
          return apply(monsters && { monsters });
        },
        walkWith: (id) => set({ monsters: { ...get().monsters, companion: id } }),
        // Starting over means a new village with its starting resources, not an empty one.
        resetWorld: () => set({ ...emptyVillage(), founded: true, wallet: startingWallet({}) }),
      };
    },
    {
      name: 'thinkle.world',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => pickVillage(s),
      merge: (persisted, current) => ({ ...current, ...readVillage(persisted) }),
    },
  ),
);
