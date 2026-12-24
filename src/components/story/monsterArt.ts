import type { MonsterId } from '@/monsters/catalog';

/** The pictures of a creature. Drawn by our own tool, see tools/village-art. */
export interface MonsterPictures {
  /** How it looks as it grows. */
  looks: readonly [first: number, second: number, third: number];
  /** Gray and grumpy. Friends who aren't in the story were never foggy. */
  muddled?: number;
}

export const MONSTER_ART: Record<MonsterId, MonsterPictures> = {
  smudge: {
    looks: [
      require('@/assets/images/monsters/smudge-1.webp'),
      require('@/assets/images/monsters/smudge-2.webp'),
      require('@/assets/images/monsters/smudge-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/smudge-muddled.webp'),
  },
  inkling: {
    looks: [
      require('@/assets/images/monsters/inkling-1.webp'),
      require('@/assets/images/monsters/inkling-2.webp'),
      require('@/assets/images/monsters/inkling-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/inkling-muddled.webp'),
  },
  grizzle: {
    looks: [
      require('@/assets/images/monsters/grizzle-1.webp'),
      require('@/assets/images/monsters/grizzle-2.webp'),
      require('@/assets/images/monsters/grizzle-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/grizzle-muddled.webp'),
  },
  splash: {
    looks: [
      require('@/assets/images/monsters/splash-1.webp'),
      require('@/assets/images/monsters/splash-2.webp'),
      require('@/assets/images/monsters/splash-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/splash-muddled.webp'),
  },
  tally: {
    looks: [
      require('@/assets/images/monsters/tally-1.webp'),
      require('@/assets/images/monsters/tally-2.webp'),
      require('@/assets/images/monsters/tally-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/tally-muddled.webp'),
  },
  jumble: {
    looks: [
      require('@/assets/images/monsters/jumble-1.webp'),
      require('@/assets/images/monsters/jumble-2.webp'),
      require('@/assets/images/monsters/jumble-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/jumble-muddled.webp'),
  },
  echo: {
    looks: [
      require('@/assets/images/monsters/echo-1.webp'),
      require('@/assets/images/monsters/echo-2.webp'),
      require('@/assets/images/monsters/echo-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/echo-muddled.webp'),
  },
  drip: {
    looks: [
      require('@/assets/images/monsters/drip-1.webp'),
      require('@/assets/images/monsters/drip-2.webp'),
      require('@/assets/images/monsters/drip-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/drip-muddled.webp'),
  },
  fogwing: {
    looks: [
      require('@/assets/images/monsters/fogwing-1.webp'),
      require('@/assets/images/monsters/fogwing-2.webp'),
      require('@/assets/images/monsters/fogwing-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/fogwing-muddled.webp'),
  },
  flurry: {
    looks: [
      require('@/assets/images/monsters/flurry-1.webp'),
      require('@/assets/images/monsters/flurry-2.webp'),
      require('@/assets/images/monsters/flurry-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/flurry-muddled.webp'),
  },
  nod: {
    looks: [
      require('@/assets/images/monsters/nod-1.webp'),
      require('@/assets/images/monsters/nod-2.webp'),
      require('@/assets/images/monsters/nod-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/nod-muddled.webp'),
  },
  snorvel: {
    looks: [
      require('@/assets/images/monsters/snorvel-1.webp'),
      require('@/assets/images/monsters/snorvel-2.webp'),
      require('@/assets/images/monsters/snorvel-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/snorvel-muddled.webp'),
  },
  gloom: {
    looks: [
      require('@/assets/images/monsters/gloom-1.webp'),
      require('@/assets/images/monsters/gloom-2.webp'),
      require('@/assets/images/monsters/gloom-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/gloom-muddled.webp'),
  },
  bolt: {
    looks: [
      require('@/assets/images/monsters/bolt-1.webp'),
      require('@/assets/images/monsters/bolt-2.webp'),
      require('@/assets/images/monsters/bolt-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/bolt-muddled.webp'),
  },
  swoop: {
    looks: [
      require('@/assets/images/monsters/swoop-1.webp'),
      require('@/assets/images/monsters/swoop-2.webp'),
      require('@/assets/images/monsters/swoop-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/swoop-muddled.webp'),
  },
  muddle: {
    looks: [
      require('@/assets/images/monsters/muddle-1.webp'),
      require('@/assets/images/monsters/muddle-2.webp'),
      require('@/assets/images/monsters/muddle-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/muddle-muddled.webp'),
  },
  beep: {
    looks: [
      require('@/assets/images/monsters/beep-1.webp'),
      require('@/assets/images/monsters/beep-2.webp'),
      require('@/assets/images/monsters/beep-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/beep-muddled.webp'),
  },
  bandi: {
    looks: [
      require('@/assets/images/monsters/bandi-1.webp'),
      require('@/assets/images/monsters/bandi-2.webp'),
      require('@/assets/images/monsters/bandi-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/bandi-muddled.webp'),
  },
  tingi: {
    looks: [
      require('@/assets/images/monsters/tingi-1.webp'),
      require('@/assets/images/monsters/tingi-2.webp'),
      require('@/assets/images/monsters/tingi-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/tingi-muddled.webp'),
  },
  gulo: {
    looks: [
      require('@/assets/images/monsters/gulo-1.webp'),
      require('@/assets/images/monsters/gulo-2.webp'),
      require('@/assets/images/monsters/gulo-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/gulo-muddled.webp'),
  },
  kislap: {
    looks: [
      require('@/assets/images/monsters/kislap-1.webp'),
      require('@/assets/images/monsters/kislap-2.webp'),
      require('@/assets/images/monsters/kislap-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/kislap-muddled.webp'),
  },
  alon: {
    looks: [
      require('@/assets/images/monsters/alon-1.webp'),
      require('@/assets/images/monsters/alon-2.webp'),
      require('@/assets/images/monsters/alon-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/alon-muddled.webp'),
  },
  bakunawa: {
    looks: [
      require('@/assets/images/monsters/bakunawa-1.webp'),
      require('@/assets/images/monsters/bakunawa-2.webp'),
      require('@/assets/images/monsters/bakunawa-3.webp'),
    ],
    muddled: require('@/assets/images/monsters/bakunawa-muddled.webp'),
  },
  dabble: {
    looks: [
      require('@/assets/images/monsters/dabble-1.webp'),
      require('@/assets/images/monsters/dabble-2.webp'),
      require('@/assets/images/monsters/dabble-3.webp'),
    ],
  },
  pipsy: {
    looks: [
      require('@/assets/images/monsters/pipsy-1.webp'),
      require('@/assets/images/monsters/pipsy-2.webp'),
      require('@/assets/images/monsters/pipsy-3.webp'),
    ],
  },
  keepsy: {
    looks: [
      require('@/assets/images/monsters/keepsy-1.webp'),
      require('@/assets/images/monsters/keepsy-2.webp'),
      require('@/assets/images/monsters/keepsy-3.webp'),
    ],
  },
  jig: {
    looks: [
      require('@/assets/images/monsters/jig-1.webp'),
      require('@/assets/images/monsters/jig-2.webp'),
      require('@/assets/images/monsters/jig-3.webp'),
    ],
  },
  blink: {
    looks: [
      require('@/assets/images/monsters/blink-1.webp'),
      require('@/assets/images/monsters/blink-2.webp'),
      require('@/assets/images/monsters/blink-3.webp'),
    ],
  },
};
