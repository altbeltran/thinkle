import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { OpeningFilm } from '@/components/opening/OpeningFilm';
import { OpeningPages } from '@/components/opening/OpeningPages';
import { useReduceMotion } from '@/hooks/useMotion';
import { useGuide } from '@/store/guide';
import { useSettings } from '@/store/settings';

/** How it all began. Everyone sees it once, new players before the welcome, and can watch it again from Story (`again`). */
export default function Opening() {
  const { again } = useLocalSearchParams<{ again?: string }>();
  const reduceMotion = useReduceMotion();
  const [failed, setFailed] = useState(false);

  const leave = () => {
    useGuide.getState().openingDone();
    if (again && router.canGoBack()) router.back();
    else router.replace(useSettings.getState().onboarded ? '/home' : '/onboarding');
  };

  return reduceMotion || failed ? (
    <OpeningPages again={!!again} onLeave={leave} />
  ) : (
    <OpeningFilm again={!!again} onLeave={leave} onFail={() => setFailed(true)} />
  );
}
