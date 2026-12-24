import { isOpen } from './buildings';
import { SPOT_IDS, type SpotId } from './map';
import { pay, type Amounts, type Wallet } from './resources';

/**
 * The Workshop turns resources into decorations. What you pay for is always what you see:
 * there is no chance involved, nothing runs out, and decorations do nothing except look nice.
 */
export type DecorationId =
  | 'flowers'
  | 'bench'
  | 'lamp'
  | 'mushrooms'
  | 'picnic'
  | 'windmill'
  | 'telescope'
  | 'fountain'
  | 'balloon'
  | 'rocket'
  | 'rainbow'
  | 'statue';

export interface DecorationDef {
  id: DecorationId;
  name: string;
  price: Amounts;
}

/** From the smallest to the grandest. Each can be made once. */
export const DECORATIONS: readonly DecorationDef[] = [
  { id: 'flowers', name: 'Flower Box', price: { wood: 25, crystal: 15 } },
  { id: 'bench', name: 'Cozy Bench', price: { wood: 50 } },
  { id: 'lamp', name: 'Star Lamp', price: { gold: 40, stone: 30 } },
  { id: 'mushrooms', name: 'Glow Mushrooms', price: { wood: 50, crystal: 40 } },
  { id: 'picnic', name: 'Picnic', price: { gold: 60, wood: 50 } },
  { id: 'windmill', name: 'Windmill', price: { wood: 90, stone: 60 } },
  { id: 'telescope', name: 'Telescope', price: { gold: 100, crystal: 80 } },
  { id: 'fountain', name: 'Fountain', price: { stone: 180, crystal: 60 } },
  { id: 'balloon', name: 'Balloon', price: { gold: 140, wood: 140 } },
  { id: 'rocket', name: 'Toy Rocket', price: { gold: 180, stone: 160 } },
  { id: 'rainbow', name: 'Rainbow', price: { gold: 150, crystal: 250 } },
  { id: 'statue', name: 'Golden Mo', price: { gold: 400, stone: 200 } },
];

export function getDecoration(id: DecorationId): DecorationDef {
  return DECORATIONS.find((d) => d.id === id)!;
}

/** Which decoration stands on which spot. Anything made but not here is kept in the Workshop. */
export type Placed = Partial<Record<SpotId, DecorationId>>;

type Has = { made: DecorationId[]; castle: number; wallet: Wallet };

/** Pays for and makes a decoration. Null when it can't be done, and then nothing changes. */
export function makeDecoration(id: DecorationId, v: Has): Pick<Has, 'made' | 'wallet'> | null {
  if (!isOpen('workshop', v.castle) || v.made.includes(id)) return null;
  const wallet = pay(v.wallet, getDecoration(id).price);
  return wallet ? { made: [...v.made, id], wallet } : null;
}

export function spotWith(id: DecorationId, placed: Placed): SpotId | null {
  return SPOT_IDS.find((s) => placed[s] === id) ?? null;
}

/**
 * Puts a decoration on a spot, taking it from wherever it stood. If something else stands there,
 * the two change places, or it goes back to the Workshop. Nothing is ever lost.
 */
export function place(id: DecorationId, spot: SpotId, made: DecorationId[], placed: Placed): Placed | null {
  if (!made.includes(id)) return null;
  const from = spotWith(id, placed);
  const there = placed[spot];
  const next = { ...placed, [spot]: id };
  if (from && from !== spot) {
    if (there) next[from] = there;
    else delete next[from];
  }
  return next;
}

export function putAway(id: DecorationId, placed: Placed): Placed {
  return Object.fromEntries(Object.entries(placed).filter(([, d]) => d !== id));
}

const known = (d: unknown): d is DecorationId => DECORATIONS.some((x) => x.id === d);

/** Safe decorations from a save or a backup file: each once, and only on spots that exist. */
export function readDecorations(made: unknown, placed: unknown): { made: DecorationId[]; placed: Placed } {
  const have = [...new Set((Array.isArray(made) ? made : []).filter(known))];
  const on = placed && typeof placed === 'object' ? (placed as Record<string, unknown>) : {};
  const out: Placed = {};
  for (const spot of SPOT_IDS) {
    const d = on[spot];
    if (known(d) && have.includes(d) && !spotWith(d, out)) out[spot] = d;
  }
  return { made: have, placed: out };
}
