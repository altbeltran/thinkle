/** How the student looks. Looks only: nothing here changes a score, and there is nothing random to open. */

export type HatId =
  'none' | 'party' | 'beanie' | 'cap' | 'salakot' | 'crown' | 'headphones' | 'chef' | 'flowers' | 'wizard' | 'bow';
export type GlassesId = 'none' | 'round' | 'shades' | 'stars' | 'hearts' | 'hero';
export type ColorId = 'classic' | 'sky' | 'mint' | 'sunshine' | 'lavender' | 'peach' | 'cloud';
export type ShoesId = 'lavender' | 'coral' | 'mint' | 'sunshine' | 'sky' | 'night';
export type WearsId = 'shorts' | 'skirt';
export type SkinId = 'light' | 'peach' | 'tan' | 'brown' | 'deep';
export type HairId = 'tuft' | 'swept' | 'curls' | 'ponytail' | 'long' | 'buns';
export type HairColorId = 'black' | 'brown' | 'red' | 'blond' | 'silver' | 'berry';

export interface Outfit {
  hat: HatId;
  glasses: GlassesId;
  /** The school colors: shorts or skirt, and the bag. */
  color: ColorId;
  shoes: ShoesId;
  wears: WearsId;
  skin: SkinId;
  hair: HairId;
  hairColor: HairColorId;
}
export type Slot = keyof Outfit;

export interface Look<Id extends string = string> {
  id: Id;
  name: string;
  /** Everyone gets these. The rest come with Plus. */
  free?: boolean;
}

export const WARDROBE: { [S in Slot]: readonly Look<Outfit[S]>[] } = {
  hat: [
    { id: 'none', name: 'No hat', free: true },
    { id: 'party', name: 'Party hat', free: true },
    { id: 'beanie', name: 'Cozy beanie' },
    { id: 'cap', name: 'Graduation cap' },
    { id: 'salakot', name: 'Salakot' },
    { id: 'crown', name: 'Crown' },
    { id: 'headphones', name: 'Headphones' },
    { id: 'chef', name: 'Chef hat' },
    { id: 'flowers', name: 'Sampaguita crown' },
    { id: 'wizard', name: 'Wizard hat' },
    { id: 'bow', name: 'Big bow' },
  ],
  glasses: [
    { id: 'none', name: 'No glasses', free: true },
    { id: 'round', name: 'Round glasses', free: true },
    { id: 'shades', name: 'Cool shades' },
    { id: 'stars', name: 'Star glasses' },
    { id: 'hearts', name: 'Heart glasses' },
    { id: 'hero', name: 'Hero mask' },
  ],
  color: [
    { id: 'classic', name: 'Classic', free: true },
    { id: 'sky', name: 'Sky' },
    { id: 'mint', name: 'Mint' },
    { id: 'sunshine', name: 'Mango' },
    { id: 'lavender', name: 'Ube' },
    { id: 'peach', name: 'Peach' },
    { id: 'cloud', name: 'Cloud' },
  ],
  shoes: [
    { id: 'coral', name: 'Coral', free: true },
    { id: 'lavender', name: 'Lavender' },
    { id: 'mint', name: 'Mint' },
    { id: 'sunshine', name: 'Sunny' },
    { id: 'sky', name: 'Sky' },
    { id: 'night', name: 'Midnight' },
  ],
  // Who you are is always free.
  wears: [
    { id: 'shorts', name: 'Shorts', free: true },
    { id: 'skirt', name: 'Skirt', free: true },
  ],
  skin: [
    { id: 'light', name: 'Light', free: true },
    { id: 'peach', name: 'Peach', free: true },
    { id: 'tan', name: 'Tan', free: true },
    { id: 'brown', name: 'Brown', free: true },
    { id: 'deep', name: 'Deep brown', free: true },
  ],
  hair: [
    { id: 'tuft', name: 'Short with a tuft', free: true },
    { id: 'swept', name: 'Short and swept', free: true },
    { id: 'curls', name: 'Curls', free: true },
    { id: 'ponytail', name: 'Ponytail', free: true },
    { id: 'long', name: 'Long', free: true },
    { id: 'buns', name: 'Two buns', free: true },
  ],
  hairColor: [
    { id: 'black', name: 'Black', free: true },
    { id: 'brown', name: 'Brown', free: true },
    { id: 'red', name: 'Red', free: true },
    { id: 'blond', name: 'Blond', free: true },
    { id: 'silver', name: 'Silver', free: true },
    { id: 'berry', name: 'Berry', free: true },
  ],
};

export const SLOTS = Object.keys(WARDROBE) as Slot[];

export const PLAIN_LOOK: Outfit = {
  hat: 'none',
  glasses: 'none',
  color: 'classic',
  shoes: 'coral',
  wears: 'shorts',
  skin: 'peach',
  hair: 'tuft',
  hairColor: 'black',
};

/** The two students to start from. Everything about them can be changed, then and later. */
export const STUDENTS: readonly { name: string; look: Pick<Outfit, 'wears' | 'hair' | 'hairColor'> }[] = [
  { name: 'Boy', look: { wears: 'shorts', hair: 'tuft', hairColor: 'black' } },
  { name: 'Girl', look: { wears: 'skirt', hair: 'ponytail', hairColor: 'brown' } },
];

export const SCHOOL_COLORS: Record<ColorId, { uniform: string; bag: string }> = {
  classic: { uniform: '#5B69F0', bag: '#FFD65A' },
  sky: { uniform: '#4FA3F7', bag: '#FFA98F' },
  mint: { uniform: '#2FBF93', bag: '#FFB36B' },
  sunshine: { uniform: '#F2A93B', bag: '#6FA8FF' },
  lavender: { uniform: '#A07BF0', bag: '#8EE0C2' },
  peach: { uniform: '#FF8A70', bag: '#9C8CF5' },
  cloud: { uniform: '#6B6890', bag: '#CFE0FF' },
};
export const SHOE_COLORS: Record<ShoesId, string> = {
  lavender: '#A98CFA',
  coral: '#FF6B7F',
  mint: '#4FD3A6',
  sunshine: '#FFCB45',
  sky: '#5AA6FF',
  night: '#4B4A6B',
};
export const SKIN_COLORS: Record<SkinId, string> = {
  light: '#FFE3CF',
  peach: '#F7C9A2',
  tan: '#E3A873',
  brown: '#B87B4E',
  deep: '#7F5138',
};
export const HAIR_COLORS: Record<HairColorId, string> = {
  black: '#4A3A55',
  brown: '#7A4A36',
  red: '#C9603A',
  blond: '#E9B45C',
  silver: '#9A97B5',
  berry: '#B4527F',
};

export function isFreeLook(slot: Slot, id: string): boolean {
  return WARDROBE[slot].some((l) => l.id === id && l.free);
}

/** What this player may wear. Unknown pieces (an old or edited save) fall back to the plain student. */
export function wearable(outfit: Partial<Record<Slot, unknown>>, plus: boolean): Outfit {
  const slot = <S extends Slot>(s: S): Outfit[S] => {
    const look = WARDROBE[s].find((l) => l.id === outfit[s] && (plus || l.free));
    return look ? look.id : PLAIN_LOOK[s];
  };
  return {
    hat: slot('hat'),
    glasses: slot('glasses'),
    color: slot('color'),
    shoes: slot('shoes'),
    wears: slot('wears'),
    skin: slot('skin'),
    hair: slot('hair'),
    hairColor: slot('hairColor'),
  };
}

export const PLUS_LOOKS = SLOTS.reduce((n, s) => n + WARDROBE[s].filter((l) => !l.free).length, 0);
