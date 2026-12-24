import type { Skill } from '@/games/registry';

/** What a creature sounds like when you tap it. */
export type Voice = 'squeak' | 'bubble' | 'chime' | 'rumble' | 'hum' | 'beep';

interface Entry {
  id: string;
  name: string;
  /** For small places. */
  short?: string;
  /** Playing games of this skill makes you better friends. */
  skill: Skill;
  voice: Voice;
  /** Who they are, in one sentence. */
  about: string;
  /** What they say when you tap them. Always kind, and never about scores. */
  lines: readonly [string, string, string];
}

/**
 * Every creature in Thinkle, in the order you can meet them. The first 23 are freed in the story.
 * The last five come to your village by themselves when you play enough games of their skill.
 *
 * Their ids are saved on players' phones and name their pictures, so never change one.
 */
export const MONSTERS = [
  // Rainbow Meadow
  {
    id: 'smudge',
    name: 'Smudge',
    skill: 'Colors',
    voice: 'bubble',
    about: 'A drop of paint that rolled off a rainbow.',
    lines: ['Squish! Hello, you.', 'Careful, I leave footprints.', 'Pink is my best color. Today.'],
  },
  {
    id: 'inkling',
    name: 'Inkling',
    skill: 'Colors',
    voice: 'squeak',
    about: 'A shy joker who writes RED in blue ink.',
    lines: ['This word is green. Or is it?', 'Eight arms, eight pens!', 'I tricked myself again. Hehe.'],
  },
  {
    id: 'grizzle',
    name: 'Grizzle the Gray',
    short: 'Grizzle',
    skill: 'Colors',
    voice: 'rumble',
    about: 'Kept the Color Key. Gives the warmest hugs.',
    lines: ['I haven’t been gray for ages!', 'Mind the horns. Hug the wool.', 'Is it nap time or snack time?'],
  },
  // Number Falls
  {
    id: 'splash',
    name: 'Splish',
    skill: 'Math',
    voice: 'bubble',
    about: 'Counts every drop in the falls, twice.',
    lines: ['One drop, two drops… me!', 'Last one in the pool is dry!', 'I’m mostly water. And jokes.'],
  },
  {
    id: 'tally',
    name: 'Tally',
    skill: 'Math',
    voice: 'beep',
    about: 'Adds things up just for fun.',
    lines: [
      'You and me: that makes two!',
      'I counted the clouds. Then they moved.',
      'Five is my favorite. Four is close.',
    ],
  },
  {
    id: 'jumble',
    name: 'Count Jumble',
    short: 'Jumble',
    skill: 'Math',
    voice: 'hum',
    about: 'A very important count who now counts very well.',
    lines: ['One does enjoy a tidy sum.', 'My monocle is only for looks.', 'Bow? No, no. A high five will do.'],
  },
  // Echo Caves
  {
    id: 'echo',
    name: 'Echo',
    skill: 'Memory',
    voice: 'squeak',
    about: 'Hears everything and remembers most of it.',
    lines: ['Hello! …ello! …lo!', 'I heard your smile from here.', 'Say something nice. I’ll repeat it!'],
  },
  {
    id: 'drip',
    name: 'Drip',
    skill: 'Memory',
    voice: 'bubble',
    about: 'Keeps the beat of the caves, one drop at a time.',
    lines: ['Drip. Drip. Drop!', 'I see you! With all my eye.', 'I know a song. It goes: plop.'],
  },
  {
    id: 'fogwing',
    name: 'Fogwing',
    skill: 'Memory',
    voice: 'hum',
    about: 'Forgot who they were once, and never will again.',
    lines: [
      'I remember you. You were kind.',
      'Three eyes, and they all like you.',
      'Follow the light. It’s usually me.',
    ],
  },
  // Starlight Peaks
  {
    id: 'flurry',
    name: 'Flurry',
    skill: 'Logic',
    voice: 'chime',
    about: 'A snowball that is warm inside.',
    lines: ['Brr-illiant to see you!', 'No two of me are alike!', 'I’m spiky, but I’m soft about it.'],
  },
  {
    id: 'nod',
    name: 'Nod',
    skill: 'Logic',
    voice: 'hum',
    about: 'Does the best thinking with both eyes closed.',
    lines: ['Zzz… oh! I was solving something.', 'I dreamed the answer was a pillow.', 'Five more minutes. Then ten.'],
  },
  {
    id: 'snorvel',
    name: 'Snorvel',
    skill: 'Logic',
    voice: 'rumble',
    about: 'Slept on the Star Key. Wakes up in a good mood.',
    lines: ['Is it spring? No? Good night!', 'I make the best snow chairs.', 'My nose is cold. My heart isn’t.'],
  },
  // Brain Fog Castle
  {
    id: 'gloom',
    name: 'Gloomlet',
    skill: 'Focus',
    voice: 'chime',
    about: 'A small ghost who was afraid of the dark.',
    lines: ['Boo! Was that too loud?', 'Can I walk with you for a bit?', 'The dark is only light, resting.'],
  },
  {
    id: 'bolt',
    name: 'Bolt',
    skill: 'Focus',
    voice: 'beep',
    about: 'Built walls of fog. Builds playgrounds again.',
    lines: ['Race you to the swings!', 'Zoom! Did you see that? Zoom!', 'I built you a slide. It’s a small slide.'],
  },
  {
    id: 'swoop',
    name: 'Captain Swoop',
    short: 'Swoop',
    skill: 'Focus',
    voice: 'squeak',
    about: 'The best pilot in the kingdom. Just ask Swoop.',
    lines: ['This is your captain speaking!', 'Clear skies, thanks to you.', 'I only crashed a little.'],
  },
  {
    id: 'muddle',
    name: 'The Brain Fog',
    short: 'Brain Fog',
    skill: 'Focus',
    voice: 'rumble',
    about: 'Was a storm of confused thoughts. Now thinks clearly.',
    lines: ['My head has never been so clear.', 'I kept the crown. It suits me.', 'Sorry about all that fog.'],
  },
  // Fiesta Land
  {
    id: 'beep',
    name: 'Beep',
    skill: 'Math',
    voice: 'beep',
    about: 'A little jeepney that knows every fare by heart.',
    lines: ['Beep beep! Room for one more!', 'Hold on, I’m turning. Wheee!', 'Next stop: anywhere you like.'],
  },
  {
    id: 'bandi',
    name: 'Bandi',
    skill: 'Colors',
    voice: 'chime',
    about: 'Dances wherever there are flags in the street.',
    lines: ['Left foot, right wing, twirl!', 'Every day can be a fiesta.', 'Shake, shake, shake!'],
  },
  {
    id: 'tingi',
    name: 'Tingi',
    skill: 'Math',
    voice: 'squeak',
    about: 'A corner shop that sells everything one piece at a time.',
    lines: ['One candy? One candy it is!', 'Open every day. Even today.', 'Your change, and a smile.'],
  },
  {
    id: 'gulo',
    name: 'Kapitan Gulo',
    short: 'Gulo',
    skill: 'Logic',
    voice: 'rumble',
    about: 'Made the biggest mess at the market. Swept it up, too.',
    lines: ['Everyone eats, and you eat first!', 'This hat is also an umbrella.', 'Order! Well… some order.'],
  },
  // Lantern Bay
  {
    id: 'kislap',
    name: 'Kislap',
    skill: 'Colors',
    voice: 'chime',
    about: 'A star lantern that learned to twinkle back.',
    lines: ['Kislap means sparkle!', 'I glow more when you’re here.', 'Make a wish. I’m a star, after all.'],
  },
  {
    id: 'alon',
    name: 'Alon',
    skill: 'Focus',
    voice: 'bubble',
    about: 'A wave that likes the shore too much to leave.',
    lines: ['I waved first!', 'Shhh… hear the sea? That’s me.', 'I go out, but I always come back.'],
  },
  {
    id: 'bakunawa',
    name: 'Bakunawa',
    skill: 'Memory',
    voice: 'rumble',
    about: 'A sea dragon who swallowed the moon, and gave it back.',
    lines: ['The moon tastes like cold rice.', 'I only look at it now. Promise.', 'Want to count stars with me?'],
  },
  // Friends who come by themselves
  {
    id: 'dabble',
    name: 'Dabble',
    skill: 'Colors',
    voice: 'squeak',
    about: 'A hedgehog who rolled through Hue Hunt and kept the colors.',
    lines: ['Which spike is your favorite?', 'I sneezed a rainbow today.', 'Pointy outside, paint inside!'],
  },
  {
    id: 'pipsy',
    name: 'Pipsy',
    skill: 'Math',
    voice: 'beep',
    about: 'A turtle who counts every step. Slowly.',
    lines: ['Step one… step two… step three…', 'My shell always adds up.', 'I’ll be there in 212 steps.'],
  },
  {
    id: 'keepsy',
    name: 'Keepsy',
    skill: 'Memory',
    voice: 'bubble',
    about: 'A snail who keeps every happy memory at home.',
    lines: ['Come in! Oh. You won’t fit.', 'I put today in the top drawer.', 'I remember when this was all grass.'],
  },
  {
    id: 'jig',
    name: 'Jig',
    skill: 'Logic',
    voice: 'hum',
    about: 'A puzzle piece who fits in anywhere.',
    lines: ['I knew we’d click!', 'Every piece has a place.', 'Have you seen my corner?'],
  },
  {
    id: 'blink',
    name: 'Blink',
    skill: 'Focus',
    voice: 'chime',
    about: 'A firefly who notices everything.',
    lines: ['I saw that! It was lovely.', 'Blink and you’ll miss… me!', 'Left a light on for you.'],
  },
] as const satisfies readonly Entry[];

export type MonsterId = (typeof MONSTERS)[number]['id'];
export type MonsterDef = Entry & { id: MonsterId };

export const MONSTER_IDS: readonly MonsterId[] = MONSTERS.map((m) => m.id);

export const isMonsterId = (id: unknown): id is MonsterId => MONSTERS.some((m) => m.id === id);

export function getMonster(id: MonsterId): MonsterDef {
  return MONSTERS.find((m) => m.id === id)!;
}
