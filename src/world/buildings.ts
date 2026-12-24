/**
 * The buildings of the village. This file says what each one is and when it appears.
 * Where it stands is in map.ts, and how it looks is in components/world/art.ts.
 */
export type BuildingId =
  'castle' | 'academy' | 'arena' | 'sanctuary' | 'workshop' | 'hall' | 'mine' | 'garden' | 'market' | 'lab';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  /** What you do there, in a few words. */
  purpose: string;
  /** The castle level that opens it. 1 = there from the start. */
  opensAt: number;
}

/**
 * Buildings that lead to something people could already do are doors, never locks: it is also on the tabs.
 * The Workshop, Mine, Market and Lab are new things that only the village has.
 */
export const BUILDINGS: readonly BuildingDef[] = [
  { id: 'castle', name: 'Thinkle Castle', purpose: 'Grow your village', opensAt: 1 },
  { id: 'academy', name: 'Brain Academy', purpose: 'Play, and earn more every round', opensAt: 1 },
  { id: 'arena', name: 'Battle Arena', purpose: 'Duels and matches', opensAt: 1 },
  { id: 'sanctuary', name: 'Monster Sanctuary', purpose: 'Visit the creatures you set free', opensAt: 2 },
  { id: 'workshop', name: 'Workshop', purpose: 'Make things for your park', opensAt: 2 },
  { id: 'hall', name: 'Hall of Legends', purpose: 'See your badges', opensAt: 3 },
  { id: 'mine', name: 'Crystal Mine', purpose: 'Extra crystals every round', opensAt: 3 },
  { id: 'garden', name: 'Mo’s Garden', purpose: 'Change your look', opensAt: 4 },
  { id: 'market', name: 'Market', purpose: 'Swap what you have too much of', opensAt: 4 },
  { id: 'lab', name: 'Research Lab', purpose: 'Make your abilities stronger', opensAt: 5 },
];

export function getBuilding(id: BuildingId): BuildingDef {
  return BUILDINGS.find((b) => b.id === id)!;
}

/** A building's name inside a sentence: the Workshop, but Mo’s Garden. */
export const withThe = (name: string) => (name.startsWith('Mo’s') ? name : `the ${name}`);

export function isOpen(id: BuildingId, castle: number): boolean {
  return castle >= getBuilding(id).opensAt;
}

/** The buildings a castle level brings. */
export function openedBy(castle: number): BuildingDef[] {
  return castle > 1 ? BUILDINGS.filter((b) => b.opensAt === castle) : [];
}
