import type { Difficulty, GameId } from '@/games/types';
import type { Hue } from '@/theme/tokens';

/**
 * Story mode: "Clear the Muddle".
 *
 * A sleepy gray fog called the Muddle has drifted over the Thinkle Kingdom.
 * It turns friendly creatures grumpy and scrambles everyone's thoughts. Mo
 * travels land by land with the player; every level is a fight against a
 * Muddled monster, and each land ends with a boss. Beating a monster doesn't
 * hurt it — it clears the Muddle, and the creature becomes a friend again.
 *
 * Difficulty is set by the level, never chosen, so the challenge rises steadily.
 */

/** Every monster gets its own silhouette so they're recognisable from their outline alone. */
export type MonsterShape =
  | 'blob'
  | 'squid'
  | 'puff'
  | 'drop'
  | 'cube'
  | 'king'
  | 'bat'
  | 'slime'
  | 'moth'
  | 'spiky'
  | 'bean'
  | 'yeti'
  | 'ghost'
  | 'storm';

/** Extras drawn on top of the body. */
export type MonsterFeature = 'sprout' | 'curlyHorns' | 'horns' | 'fins' | 'antenna' | 'crown' | 'monocle' | 'nightcap';

/** Animal badge shown for each monster (see components/story/monsterIcons). */
export type MonsterIcon =
  | 'pig'
  | 'hippo'
  | 'bear'
  | 'duck'
  | 'llama'
  | 'cheetah'
  | 'squirrel'
  | 'monkey'
  | 'owl'
  | 'penguin'
  | 'sloth'
  | 'panda'
  | 'koala'
  | 'lion';

export interface MonsterDef {
  id: string;
  name: string;
  /** Animal badge art. When set it replaces the older body-shape art. */
  icon?: MonsterIcon;
  shape: MonsterShape;
  /** 1 = big single eye, 3 = a third eye on the forehead. Default 2. */
  eyes?: 1 | 2 | 3;
  features?: MonsterFeature[];
  /** Body color while Muddled (grumpy) and once freed (happy). */
  muddled: string;
  freed: string;
  accent: string;
}

export interface StoryLine {
  who: 'mo' | 'monster';
  text: string;
}

export interface StoryLevel {
  id: string;
  chapterId: string;
  /** 1-based position inside the chapter. */
  number: number;
  title: string;
  monsterId: string;
  boss: boolean;
  /** Games in order; bosses switch game as their health drops (one phase per game). */
  games: GameId[];
  difficulty: Difficulty;
  /** Monster health in hits. Right answers hit; combos hit harder. */
  hp: number;
  timeMs: number;
  intro: StoryLine[];
  win: string;
  lose: string;
}

export interface Chapter {
  id: string;
  number: number;
  land: string;
  hue: Hue;
  blurb: string;
  intro: StoryLine[];
  levels: StoryLevel[];
}

export const MONSTERS: Record<string, MonsterDef> = {
  // Land 1 · Rainbow Meadow
  smudge: {
    id: 'smudge',
    icon: 'pig',
    name: 'Smudge',
    shape: 'blob',
    features: ['sprout'],
    muddled: '#9A98AE',
    freed: '#FF9EB5',
    accent: '#6E6A86',
  },
  inkling: {
    id: 'inkling',
    icon: 'hippo',
    name: 'Inkling',
    shape: 'squid',
    muddled: '#8E8AA8',
    freed: '#B794FF',
    accent: '#5F5A7E',
  },
  grizzle: {
    id: 'grizzle',
    icon: 'bear',
    name: 'Grizzle the Gray',
    shape: 'puff',
    features: ['curlyHorns'],
    muddled: '#A3A1B5',
    freed: '#FFB4A2',
    accent: '#6E6A86',
  },
  // Land 2 · Number Falls
  splash: {
    id: 'splash',
    icon: 'duck',
    name: 'Splish',
    shape: 'drop',
    features: ['fins'],
    muddled: '#8C9BB0',
    freed: '#7CC4FF',
    accent: '#5D6B80',
  },
  tally: {
    id: 'tally',
    icon: 'llama',
    name: 'Tally',
    shape: 'cube',
    features: ['antenna'],
    muddled: '#97A0B0',
    freed: '#FFD666',
    accent: '#636C7C',
  },
  jumble: {
    id: 'jumble',
    icon: 'cheetah',
    name: 'Count Jumble',
    shape: 'king',
    features: ['crown', 'monocle'],
    muddled: '#8F8BAE',
    freed: '#9F86FF',
    accent: '#59547D',
  },
  // Land 3 · Echo Caves
  echo: {
    id: 'echo',
    icon: 'squirrel',
    name: 'Echo',
    shape: 'bat',
    muddled: '#8FA59D',
    freed: '#6EE7B7',
    accent: '#5D7068',
  },
  drip: {
    id: 'drip',
    icon: 'monkey',
    name: 'Drip',
    shape: 'slime',
    eyes: 1,
    muddled: '#93A3A0',
    freed: '#8EE8D8',
    accent: '#5F6F6C',
  },
  fogwing: {
    id: 'fogwing',
    icon: 'owl',
    name: 'Fogwing',
    shape: 'moth',
    eyes: 3,
    muddled: '#7F8C99',
    freed: '#5FD4A6',
    accent: '#525C66',
  },
  // Land 4 · Starlight Peaks
  flurry: {
    id: 'flurry',
    icon: 'penguin',
    name: 'Flurry',
    shape: 'spiky',
    muddled: '#A9ADBF',
    freed: '#FFE08A',
    accent: '#717589',
  },
  nod: {
    id: 'nod',
    icon: 'sloth',
    name: 'Nod',
    shape: 'bean',
    features: ['nightcap'],
    muddled: '#9DA0B8',
    freed: '#FFB870',
    accent: '#6A6D85',
  },
  snorvel: {
    id: 'snorvel',
    icon: 'panda',
    name: 'Snorvel',
    shape: 'yeti',
    features: ['horns'],
    muddled: '#B3B6C8',
    freed: '#F4F7FF',
    accent: '#7A7E95',
  },
  // Land 5 · Muddle Castle
  gloom: {
    id: 'gloom',
    icon: 'koala',
    name: 'Gloomlet',
    shape: 'ghost',
    muddled: '#7E7A96',
    freed: '#C9A7FF',
    accent: '#4F4B69',
  },
  muddle: {
    id: 'muddle',
    icon: 'lion',
    name: 'The Great Muddle',
    shape: 'storm',
    eyes: 3,
    features: ['crown'],
    muddled: '#6F6B88',
    freed: '#A78BFA',
    accent: '#45415E',
  },
};

const level = (l: Omit<StoryLevel, 'boss'> & { boss?: boolean }): StoryLevel => ({ boss: false, ...l });

export const CHAPTERS: Chapter[] = [
  {
    id: 'meadow',
    number: 1,
    land: 'Rainbow Meadow',
    hue: 'coral',
    blurb: 'The Muddle has drained the meadow of its colors.',
    intro: [
      { who: 'mo', text: 'Oh no! The Muddle rolled into Rainbow Meadow and the colors are fading!' },
      { who: 'mo', text: 'Grumpy little Muddlers are everywhere. Sharp thinking clears the fog — let’s go!' },
    ],
    levels: [
      level({
        id: 'meadow-1',
        chapterId: 'meadow',
        number: 1,
        title: 'A Smudge in the Grass',
        monsterId: 'smudge',
        games: ['color-match'],
        difficulty: 'easy',
        hp: 8,
        timeMs: 40_000,
        intro: [
          { who: 'monster', text: 'Colors? Pfft. Everything is gray now!' },
          { who: 'mo', text: 'Name the right colors and the Muddle will melt away!' },
          { who: 'mo', text: 'Watch out: fog attacks steal your time. Right answers win it back!' },
        ],
        win: 'Ooh… I feel pink again! Thank you!',
        lose: 'Hehe, still gray! Come back and try again!',
      }),
      level({
        id: 'meadow-2',
        chapterId: 'meadow',
        number: 2,
        title: 'Inkling’s Trick',
        monsterId: 'inkling',
        games: ['stroop'],
        difficulty: 'easy',
        hp: 8,
        timeMs: 40_000,
        intro: [
          { who: 'monster', text: 'I write RED in blue ink. Bet you can’t tell!' },
          { who: 'mo', text: 'Easy — we read the INK, not the word.' },
        ],
        win: 'You saw right through my trick! I’m purple again!',
        lose: 'Tricked you! …Want a rematch?',
      }),
      level({
        id: 'meadow-3',
        chapterId: 'meadow',
        number: 3,
        title: 'Smudge Returns',
        monsterId: 'smudge',
        games: ['color-match'],
        difficulty: 'medium',
        hp: 12,
        timeMs: 45_000,
        intro: [
          { who: 'monster', text: 'I brought more colors to mix you up!' },
          { who: 'mo', text: 'More colors, more fun. Stay sharp!' },
        ],
        win: 'Okay, okay, you really know your colors!',
        lose: 'So many colors! Shake it off and try again.',
      }),
      level({
        id: 'meadow-4',
        chapterId: 'meadow',
        number: 4,
        title: 'Inkling Gets Sneaky',
        monsterId: 'inkling',
        games: ['stroop'],
        difficulty: 'medium',
        hp: 12,
        timeMs: 45_000,
        intro: [
          { who: 'monster', text: 'Now I’ll flip the rules when you least expect it!' },
          { who: 'mo', text: 'Read every question carefully. We’ve got this.' },
        ],
        win: 'Sneaky AND smart! I give up — friends?',
        lose: 'Gotcha! But you’re getting closer…',
      }),
      level({
        id: 'meadow-boss',
        chapterId: 'meadow',
        number: 5,
        boss: true,
        title: 'Boss: Grizzle the Gray',
        monsterId: 'grizzle',
        games: ['color-match', 'stroop'],
        difficulty: 'medium',
        hp: 18,
        timeMs: 60_000,
        intro: [
          { who: 'monster', text: 'I am GRIZZLE! I swallowed every color in the meadow!' },
          { who: 'mo', text: 'Then we’ll win them back, one right answer at a time!' },
          { who: 'monster', text: 'When I’m half gone I’ll switch tricks. You’ll never keep up!' },
        ],
        win: 'Aaah… the colors… they’re back! I feel so warm and fuzzy!',
        lose: 'GRAY FOREVER! …Hmm, unless you try again.',
      }),
    ],
  },
  {
    id: 'falls',
    number: 2,
    land: 'Number Falls',
    hue: 'sky',
    blurb: 'The Muddle is jumbling every number in the waterfall.',
    intro: [
      { who: 'mo', text: 'Listen! The waterfall counts as it splashes — but the numbers are all jumbled.' },
      { who: 'mo', text: 'Quick sums will untangle them. Ready, math hero?' },
    ],
    levels: [
      level({
        id: 'falls-1',
        chapterId: 'falls',
        number: 1,
        title: 'Splish Splash Sums',
        monsterId: 'splash',
        games: ['math-rush'],
        difficulty: 'easy',
        hp: 10,
        timeMs: 45_000,
        intro: [
          { who: 'monster', text: 'Two plus two is… fish! Hehe!' },
          { who: 'mo', text: 'Let’s show Splish how numbers really work.' },
        ],
        win: 'Four! It was four! I remember now!',
        lose: 'Fish! Fish! …Try again?',
      }),
      level({
        id: 'falls-2',
        chapterId: 'falls',
        number: 2,
        title: 'Tally’s Rainbow',
        monsterId: 'tally',
        games: ['color-math'],
        difficulty: 'easy',
        hp: 8,
        timeMs: 50_000,
        intro: [
          { who: 'monster', text: 'I painted my sums in colors. Which one do you need? Guess!' },
          { who: 'mo', text: 'We never guess — we solve the right color!' },
        ],
        win: 'You picked the right color every time! I’m sunny again!',
        lose: 'Wrong color, hehe! Ready for another go?',
      }),
      level({
        id: 'falls-3',
        chapterId: 'falls',
        number: 3,
        title: 'Splish Speeds Up',
        monsterId: 'splash',
        games: ['math-rush'],
        difficulty: 'medium',
        hp: 14,
        timeMs: 50_000,
        intro: [
          { who: 'monster', text: 'Times tables! Big numbers! Run away!' },
          { who: 'mo', text: 'Big numbers are just small numbers stacked up. Go!' },
        ],
        win: 'Wow, you’re fast! The falls are counting again!',
        lose: 'Too many numbers? Take a breath and try again.',
      }),
      level({
        id: 'falls-4',
        chapterId: 'falls',
        number: 4,
        title: 'Tally’s Tricky Paint',
        monsterId: 'tally',
        games: ['color-math'],
        difficulty: 'medium',
        hp: 10,
        timeMs: 55_000,
        intro: [
          { who: 'monster', text: 'More sums, more colors, more trouble!' },
          { who: 'mo', text: 'Find the color first, then solve. Easy peasy.' },
        ],
        win: 'Okay, you’re a color-math champion!',
        lose: 'So close! Want to paint it again?',
      }),
      level({
        id: 'falls-boss',
        chapterId: 'falls',
        number: 5,
        boss: true,
        title: 'Boss: Count Jumble',
        monsterId: 'jumble',
        games: ['math-rush', 'color-math'],
        difficulty: 'medium',
        hp: 20,
        timeMs: 75_000,
        intro: [
          { who: 'monster', text: 'Behold! I am COUNT JUMBLE, ruler of mixed-up numbers!' },
          { who: 'mo', text: 'Your reign ends now, Count. We’re un-jumbling everything!' },
          { who: 'monster', text: 'Halfway through I’ll paint my sums. Mwa-ha-ha!' },
        ],
        win: 'One, two, three… everything adds up! What a relief!',
        lose: 'Jumbled again! …But you nearly had me.',
      }),
    ],
  },
  {
    id: 'caves',
    number: 3,
    land: 'Echo Caves',
    hue: 'mint',
    blurb: 'Deep in the caves, the Muddle makes everyone forget.',
    intro: [
      { who: 'mo', text: 'It’s dark in here… and the Muddle is making everyone forget things!' },
      { who: 'mo', text: 'Remember numbers and spot patterns to light the way.' },
    ],
    levels: [
      level({
        id: 'caves-1',
        chapterId: 'caves',
        number: 1,
        title: 'Echo’s Numbers',
        monsterId: 'echo',
        games: ['number-memory'],
        difficulty: 'easy',
        hp: 5,
        timeMs: 70_000,
        intro: [
          { who: 'monster', text: 'I say a number once… then poof! Forgotten!' },
          { who: 'mo', text: 'Not by us. Watch closely, then type it back.' },
        ],
        win: 'You remembered! Now I remember too! Squeak!',
        lose: 'Poof, forgotten! Try remembering again?',
      }),
      level({
        id: 'caves-2',
        chapterId: 'caves',
        number: 2,
        title: 'Drip’s Pattern',
        monsterId: 'drip',
        games: ['pattern-logic'],
        difficulty: 'easy',
        hp: 7,
        timeMs: 60_000,
        intro: [
          { who: 'monster', text: 'Drip, drip, drip… what comes next? Nobody knows!' },
          { who: 'mo', text: 'Everything has a pattern. Let’s find it!' },
        ],
        win: 'Drip, drip, DROP! You found my rhythm!',
        lose: 'Drip… drip… try again?',
      }),
      level({
        id: 'caves-3',
        chapterId: 'caves',
        number: 3,
        title: 'Echo Echo Echo',
        monsterId: 'echo',
        games: ['number-memory'],
        difficulty: 'medium',
        hp: 6,
        timeMs: 80_000,
        intro: [
          { who: 'monster', text: 'Longer numbers! Faster flashes!' },
          { who: 'mo', text: 'Say it in your head as it flashes. That helps!' },
        ],
        win: 'What a memory! The cave is glowing!',
        lose: 'Echo… echo… one more time?',
      }),
      level({
        id: 'caves-4',
        chapterId: 'caves',
        number: 4,
        title: 'Drip’s Deep Puzzle',
        monsterId: 'drip',
        games: ['pattern-logic'],
        difficulty: 'medium',
        hp: 9,
        timeMs: 70_000,
        intro: [
          { who: 'monster', text: 'Multiplying patterns! Squares! You’ll be lost forever!' },
          { who: 'mo', text: 'Check the gaps between numbers. Lost? Never.' },
        ],
        win: 'You cracked it! I sparkle like crystal now!',
        lose: 'Tricky, right? Try again!',
      }),
      level({
        id: 'caves-boss',
        chapterId: 'caves',
        number: 5,
        boss: true,
        title: 'Boss: Fogwing',
        monsterId: 'fogwing',
        games: ['pattern-logic', 'number-memory'],
        difficulty: 'medium',
        hp: 12,
        timeMs: 100_000,
        intro: [
          { who: 'monster', text: 'I am FOGWING. My wings blow forgetting into every corner!' },
          { who: 'mo', text: 'Then we’ll remember twice as hard!' },
          { who: 'monster', text: 'Patterns first… then numbers. Can your brain do both?' },
        ],
        win: 'The fog… is lifting! I can see the cave crystals again!',
        lose: 'Forgotten! …Remember to try again, hehe.',
      }),
    ],
  },
  {
    id: 'peaks',
    number: 4,
    land: 'Starlight Peaks',
    hue: 'peach',
    blurb: 'Sleepy clouds cover the mountain stars.',
    intro: [
      { who: 'mo', text: 'Brrr! The Muddle blew sleepy clouds over the mountain stars.' },
      { who: 'mo', text: 'Sharp memories wake the stars up. Remember where each star shines — never a cloud!' },
    ],
    levels: [
      level({
        id: 'peaks-1',
        chapterId: 'peaks',
        number: 1,
        title: 'Flurry’s Stars',
        monsterId: 'flurry',
        games: ['reaction-rush'],
        difficulty: 'easy',
        hp: 6,
        timeMs: 70_000,
        intro: [
          { who: 'monster', text: 'Whoosh! I hide the stars the moment you see them!' },
          { who: 'mo', text: 'Then we’ll remember where they were. Every single one!' },
        ],
        win: 'You remembered them all! I’m bright and sparkly again!',
        lose: 'Whoosh! The stars slipped away this time!',
      }),
      level({
        id: 'peaks-2',
        chapterId: 'peaks',
        number: 2,
        title: 'Nod’s Ink Spell',
        monsterId: 'nod',
        games: ['stroop'],
        difficulty: 'hard',
        hp: 12,
        timeMs: 50_000,
        intro: [
          { who: 'monster', text: 'Yaaawn… I’ll mix inks AND words. Sleepy brains can’t tell!' },
          { who: 'mo', text: 'Our brains are wide awake!' },
        ],
        win: 'I’m… awake! And smiling! Thank you!',
        lose: 'Zzz… you can do it next time.',
      }),
      level({
        id: 'peaks-3',
        chapterId: 'peaks',
        number: 3,
        title: 'Flurry’s Blizzard',
        monsterId: 'flurry',
        games: ['reaction-rush'],
        difficulty: 'medium',
        hp: 8,
        timeMs: 90_000,
        intro: [
          { who: 'monster', text: 'Now with sleepy clouds! Remember a cloud and — yawn — no hit!' },
          { who: 'mo', text: 'Stars only. Forget the clouds!' },
        ],
        win: 'No cloud could fool you!',
        lose: 'A blizzard of clouds! Try again?',
      }),
      level({
        id: 'peaks-4',
        chapterId: 'peaks',
        number: 4,
        title: 'Nod’s Color Storm',
        monsterId: 'nod',
        games: ['color-match'],
        difficulty: 'hard',
        hp: 16,
        timeMs: 50_000,
        intro: [
          { who: 'monster', text: 'Seven colors at once! Your eyes will get sleepy…' },
          { who: 'mo', text: 'Not today, Nod!' },
        ],
        win: 'Every color, perfectly! I’m wide awake now!',
        lose: 'So many colors… one more try!',
      }),
      level({
        id: 'peaks-boss',
        chapterId: 'peaks',
        number: 5,
        boss: true,
        title: 'Boss: Snorvel',
        monsterId: 'snorvel',
        games: ['reaction-rush', 'stroop'],
        difficulty: 'hard',
        hp: 18,
        timeMs: 100_000,
        intro: [
          { who: 'monster', text: 'SNOOOORE! Who dares wake Snorvel, keeper of the sleepy clouds?' },
          { who: 'mo', text: 'We do! The stars need to shine again!' },
          { who: 'monster', text: 'Clouds first, then my ink spell. Nobody stays awake that long!' },
        ],
        win: 'Yaaawn… what a nice morning! The stars are so pretty!',
        lose: 'Snore… you almost woke me. Try again!',
      }),
    ],
  },
  {
    id: 'castle',
    number: 5,
    land: 'Muddle Castle',
    hue: 'grape',
    blurb: 'The heart of the fog. The Great Muddle waits inside.',
    intro: [
      { who: 'mo', text: 'This is it — Muddle Castle, where all the fog comes from.' },
      { who: 'mo', text: 'Everything we’ve learned, all at once. I believe in you!' },
    ],
    levels: [
      level({
        id: 'castle-1',
        chapterId: 'castle',
        number: 1,
        title: 'Gloomlet at the Gate',
        monsterId: 'gloom',
        games: ['color-math'],
        difficulty: 'hard',
        hp: 10,
        timeMs: 60_000,
        intro: [
          { who: 'monster', text: 'None shall pass the gate! Unless… you solve my colored sums.' },
          { who: 'mo', text: 'Deal!' },
        ],
        win: 'The gate is open! And the fog is gone! Hooray!',
        lose: 'The gate stays shut… for now!',
      }),
      level({
        id: 'castle-2',
        chapterId: 'castle',
        number: 2,
        title: 'The Pattern Halls',
        monsterId: 'drip',
        games: ['pattern-logic'],
        difficulty: 'hard',
        hp: 10,
        timeMs: 75_000,
        intro: [
          { who: 'monster', text: 'Drip? Oh no, the Muddle caught me again!' },
          { who: 'mo', text: 'Hang on, Drip! One more pattern puzzle and you’re free.' },
        ],
        win: 'Free again! Go get the Great Muddle!',
        lose: 'Drip… help… try again!',
      }),
      level({
        id: 'castle-3',
        chapterId: 'castle',
        number: 3,
        title: 'The Counting Tower',
        monsterId: 'splash',
        games: ['math-rush'],
        difficulty: 'hard',
        hp: 18,
        timeMs: 55_000,
        intro: [
          { who: 'monster', text: 'The tower is full of the hardest sums ever!' },
          { who: 'mo', text: 'Good thing we’ve practiced. Climb!' },
        ],
        win: 'You reached the top! The throne room is next!',
        lose: 'The tower wobbles… climb again?',
      }),
      level({
        id: 'castle-4',
        chapterId: 'castle',
        number: 4,
        title: 'The Memory Vault',
        monsterId: 'echo',
        games: ['number-memory'],
        difficulty: 'hard',
        hp: 6,
        timeMs: 90_000,
        intro: [
          { who: 'monster', text: 'The Great Muddle locked the throne room with a long, long number!' },
          { who: 'mo', text: 'We’ll remember every digit.' },
        ],
        win: 'Click! The vault is open!',
        lose: 'The lock stays shut. Try again!',
      }),
      level({
        id: 'castle-boss',
        chapterId: 'castle',
        number: 5,
        boss: true,
        title: 'Final Boss: The Great Muddle',
        monsterId: 'muddle',
        games: ['color-match', 'math-rush', 'stroop', 'reaction-rush'],
        difficulty: 'hard',
        hp: 28,
        timeMs: 125_000,
        intro: [
          { who: 'monster', text: 'So. You cleared my fog from the whole kingdom.' },
          { who: 'monster', text: 'But I am THE GREAT MUDDLE. Colors, numbers, tricks and stars — I have them all!' },
          { who: 'mo', text: 'And we beat every one of them. Together, one last time!' },
        ],
        win: 'The fog… is gone? I feel… clear. And happy. Can we be friends?',
        lose: 'The Muddle remains… but I see you getting stronger.',
      }),
    ],
  },
];

export const ALL_LEVELS: StoryLevel[] = CHAPTERS.flatMap((c) => c.levels);

export function getLevel(id: string): StoryLevel | undefined {
  return ALL_LEVELS.find((l) => l.id === id);
}

export function getChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function getMonster(id: string): MonsterDef {
  const m = MONSTERS[id];
  if (!m) throw new Error(`Unknown monster: ${id}`);
  return m;
}
