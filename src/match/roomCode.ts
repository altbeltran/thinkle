/** Room codes are easy to say out loud: a short word and three digits, like MANGO-428. */
// prettier-ignore
export const CODE_WORDS = [
  'APPLE', 'BEACH', 'BERRY', 'BREAD', 'BRUSH', 'CANDY', 'CHAIR', 'CLOCK', 'CLOUD', 'COCOA',
  'CORAL', 'DAISY', 'DANCE', 'EAGLE', 'EARTH', 'FLUTE', 'GRAPE', 'GUAVA', 'HONEY', 'HORSE',
  'JELLY', 'JUICE', 'KOALA', 'LEMON', 'LIGHT', 'MAGIC', 'MANGO', 'MAPLE', 'MELON', 'MOUSE',
  'MUSIC', 'OCEAN', 'OLIVE', 'PANDA', 'PAPER', 'PEACH', 'PEARL', 'PIANO', 'PIZZA', 'PLANT',
  'RIVER', 'ROBOT', 'SHELL', 'SMILE', 'SPOON', 'STORY', 'SUGAR', 'TABLE', 'TIGER', 'TOAST',
  'TRAIN', 'TULIP', 'WATER', 'WHALE', 'ZEBRA',
] as const;

export function makeRoomCode(rng: () => number): string {
  const word = CODE_WORDS[Math.floor(rng() * CODE_WORDS.length)];
  return `${word}-${100 + Math.floor(rng() * 900)}`;
}

/** Reads a code however it was typed ("mango 428", "Mango428"). Null if it can't be a code. */
export function parseRoomCode(typed: string): string | null {
  const m = /^\s*([a-z]{5})[\s\-–—_.]*(\d{3})\s*$/i.exec(typed);
  if (!m) return null;
  const word = m[1].toUpperCase();
  return (CODE_WORDS as readonly string[]).includes(word) ? `${word}-${m[2]}` : null;
}
