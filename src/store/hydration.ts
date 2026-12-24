import { useEffect, useState } from 'react';

import { useProgress } from './progress';
import { useSettings } from './settings';
import { useDuel } from './duel';
import { useEntitlements } from './entitlements';
import { useGuide } from './guide';
import { useHistory } from './history';
import { useOnline } from './online';
import { useStory } from './story';
import { useWardrobe } from './wardrobe';
import { useWorkouts } from './workouts';
import { useWorld } from './world';

/** True once all persisted stores have loaded from AsyncStorage. */
const STORES = [
  useProgress,
  useSettings,
  useStory,
  useDuel,
  useEntitlements,
  useWardrobe,
  useWorkouts,
  useHistory,
  useOnline,
  useWorld,
  useGuide,
];
const allHydrated = () => STORES.every((s) => s.persist.hasHydrated());

export function useStoresHydrated(): boolean {
  const [hydrated, setHydrated] = useState(allHydrated);
  useEffect(() => {
    const check = () => setHydrated(allHydrated());
    const unsubs = STORES.map((s) => s.persist.onFinishHydration(check));
    check();
    return () => unsubs.forEach((u) => u());
  }, []);
  return hydrated;
}
