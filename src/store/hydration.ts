import { useEffect, useState } from 'react';

import { useProgress } from './progress';
import { useSettings } from './settings';
import { useDuel } from './duel';
import { useStory } from './story';

/** True once all persisted stores have loaded from AsyncStorage. */
const STORES = [useProgress, useSettings, useStory, useDuel];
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
