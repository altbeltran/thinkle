import type { BuildingId } from './buildings';

/**
 * Where everything stands in the village, in points on the map before it is fitted to the phone.
 * x goes right and y goes down. Each spot is where the thing touches the ground.
 */
export interface Spot {
  x: number;
  y: number;
}

export const MAP = { width: 1160, height: 1190 };
/** What the phone shows first: the home island, with the two back islands peeking over it. */
export const START_VIEW: Spot = { x: 580, y: 385 };
/** Map points that fit across a phone at first. */
export const VIEW_WIDTH = 470;

export const HOME_ISLAND: Spot = { x: 580, y: 455 };
export const STUDENT_SPOT: Spot = { x: 520, y: 563 };
/** The open island for decorations. It has no building, so it is never under the Brain Fog. */
export const PARK: Spot = { x: 580, y: 1000 };

/** Buildings on the home island. The castle stands at the back, so nothing hides behind it. */
export const HOME_SPOTS: Record<'castle' | 'academy' | 'arena', Spot> = {
  castle: { x: 580, y: 420 },
  academy: { x: 434, y: 492 },
  arena: { x: 726, y: 492 },
};

export type IsletBuilding = Exclude<BuildingId, keyof typeof HOME_SPOTS>;

export interface IsletDef {
  building: IsletBuilding;
  art: 'islet-1' | 'islet-2' | 'islet-3' | 'islet-4' | 'islet-5' | 'islet-6' | 'islet-7';
  at: Spot;
  /** The stepping stones that lead there. */
  stones: Spot & { flip: boolean };
  /** Drawn before or after the home island. */
  behind: boolean;
}

/** The small islands, each with one building. Those further back come first, so nearer ones cover them. */
export const ISLETS: readonly IsletDef[] = [
  {
    building: 'sanctuary',
    art: 'islet-1',
    at: { x: 454, y: 198 },
    stones: { x: 516, y: 318, flip: false },
    behind: true,
  },
  { building: 'hall', art: 'islet-2', at: { x: 708, y: 194 }, stones: { x: 646, y: 314, flip: true }, behind: true },
  { building: 'lab', art: 'islet-7', at: { x: 968, y: 262 }, stones: { x: 846, y: 312, flip: true }, behind: true },
  { building: 'mine', art: 'islet-5', at: { x: 180, y: 492 }, stones: { x: 316, y: 500, flip: true }, behind: true },
  { building: 'market', art: 'islet-6', at: { x: 980, y: 560 }, stones: { x: 844, y: 540, flip: false }, behind: true },
  { building: 'garden', art: 'islet-3', at: { x: 436, y: 776 }, stones: { x: 500, y: 652, flip: true }, behind: false },
  {
    building: 'workshop',
    art: 'islet-4',
    at: { x: 724, y: 776 },
    stones: { x: 660, y: 652, flip: false },
    behind: false,
  },
];

export function spotOf(id: BuildingId): Spot {
  if (id === 'castle' || id === 'academy' || id === 'arena') return HOME_SPOTS[id];
  return ISLETS.find((i) => i.building === id)!.at;
}

/** Where decorations can stand. The names are saved on phones, so never rename one. */
export const SPOT_IDS = [
  'park-1',
  'park-2',
  'park-3',
  'park-4',
  'park-5',
  'park-6',
  'park-7',
  'park-8',
  'park-9',
  'home-1',
] as const;
export type SpotId = (typeof SPOT_IDS)[number];

const park = (x: number, y: number): Spot => ({ x: PARK.x + x, y: PARK.y + y });
/** Eight around the park, one in its middle, and one on the home island. Back to front, so nearer ones cover others. */
export const DECORATION_SPOTS: readonly (Spot & { id: SpotId })[] = [
  { id: 'park-2', ...park(0, -66) },
  { id: 'park-1', ...park(-98, -56) },
  { id: 'park-3', ...park(98, -56) },
  { id: 'park-4', ...park(-162, 0) },
  { id: 'park-5', ...park(162, 0) },
  { id: 'park-9', ...park(0, 0) },
  { id: 'park-6', ...park(-98, 50) },
  { id: 'park-8', ...park(98, 50) },
  { id: 'park-7', ...park(0, 64) },
  { id: 'home-1', x: 649, y: 546 },
];
