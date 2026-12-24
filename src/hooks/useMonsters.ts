import { useMemo } from 'react';

import type { MonsterId } from '@/monsters/catalog';
import { freeMonsters } from '@/monsters/collection';
import type { Friends } from '@/monsters/friends';
import { useProgress } from '@/store/progress';
import { useStory } from '@/store/story';
import { useWorld } from '@/store/world';

/** The creatures that are free, how good a friend each one is, and who walks beside you. */
export function useMonsters(): { free: readonly MonsterId[]; friends: Friends; companion: MonsterId | null } {
  const stars = useStory((s) => s.stars);
  const stats = useProgress((s) => s.stats);
  const friends = useWorld((s) => s.monsters);
  const free = useMemo(() => freeMonsters(stars, stats), [stars, stats]);
  const { companion } = friends;
  return { free, friends, companion: companion && free.includes(companion) ? companion : null };
}
