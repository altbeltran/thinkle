/**
 * Online names are built from these two lists and nothing else, so a name can't hold a real
 * name, an insult or a phone number. A phone sends two positions, never text.
 *
 * Only ever add to the end: a saved name is a pair of positions.
 */
// prettier-ignore
const FIRST = [
  'Brave', 'Bright', 'Bubbly', 'Calm', 'Cheery', 'Clever', 'Cosmic', 'Cozy', 'Curious', 'Daring',
  'Dizzy', 'Fuzzy', 'Gentle', 'Giggly', 'Golden', 'Happy', 'Jolly', 'Kind', 'Lucky', 'Mighty',
  'Nimble', 'Peppy', 'Quick', 'Quiet', 'Shiny', 'Snappy', 'Sparkly', 'Sunny', 'Swift', 'Zippy',
] as const;
// prettier-ignore
const SECOND = [
  'Mango', 'Panda', 'Comet', 'Otter', 'Falcon', 'Biscuit', 'Tarsier', 'Cloud', 'Dolphin', 'Firefly',
  'Gecko', 'Kite', 'Koala', 'Lantern', 'Maya', 'Noodle', 'Parrot', 'Pebble', 'Penguin', 'Pomelo',
  'Puffin', 'Robot', 'Rocket', 'Starfish', 'Tamaraw', 'Tiger', 'Turtle', 'Waffle', 'Whale', 'Yoyo',
] as const;

export type NameParts = [first: number, second: number];

const at = (list: readonly string[], i: unknown) =>
  Number.isInteger(i) && (i as number) >= 0 && (i as number) < list.length;

export function isNameParts(value: unknown): value is NameParts {
  return Array.isArray(value) && value.length === 2 && at(FIRST, value[0]) && at(SECOND, value[1]);
}

export function nameText([first, second]: NameParts): string {
  return `${FIRST[first]} ${SECOND[second]}`;
}

export function randomName(rng: () => number): NameParts {
  return [Math.floor(rng() * FIRST.length), Math.floor(rng() * SECOND.length)];
}
