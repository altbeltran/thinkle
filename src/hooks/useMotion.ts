import { useReducedMotion } from 'react-native-reanimated';

import { useSettings } from '@/store/settings';

/** True when either the device or the in-app setting asks for reduced motion. */
export function useReduceMotion(): boolean {
  const system = useReducedMotion();
  const setting = useSettings((s) => s.reduceMotion);
  return system || setting;
}
