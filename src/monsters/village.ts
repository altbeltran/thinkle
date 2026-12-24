import { createRng, hashString } from '@/games/rng';
import type { IsletBuilding, Spot } from '@/world/map';
import type { MonsterId } from './catalog';

/** Where a creature stands on each island, clear of the building and its sign. */
export const ISLET_SPOTS: Partial<Record<IsletBuilding, Spot>> = {
  sanctuary: { x: 524, y: 224 },
  hall: { x: 630, y: 220 },
  garden: { x: 512, y: 802 },
  workshop: { x: 648, y: 802 },
  mine: { x: 256, y: 518 },
  market: { x: 904, y: 586 },
};
/** Beside the student, for the one who walks along. */
export const COMPANION_SPOT: Spot = { x: 640, y: 560 };

/**
 * Who is out on the islands today. Different creatures every day, the same ones all day long, and
 * never the companion, who is with you. The Sanctuary comes first, since they live there.
 */
export function whoIsOut(
  free: readonly MonsterId[],
  companion: MonsterId | null,
  open: (id: IsletBuilding) => boolean,
  day: string,
): Partial<Record<IsletBuilding, MonsterId>> {
  const rng = createRng(hashString(`village ${day}`));
  const queue = free
    .filter((id) => id !== companion)
    .map((id) => ({ id, at: rng() }))
    .sort((a, b) => a.at - b.at);
  const out: Partial<Record<IsletBuilding, MonsterId>> = {};
  for (const island of Object.keys(ISLET_SPOTS) as IsletBuilding[]) {
    if (!open(island)) continue;
    const next = queue.shift();
    if (!next) break;
    out[island] = next.id;
  }
  return out;
}
