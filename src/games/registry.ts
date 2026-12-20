import type { Hue } from '@/theme/tokens';
import type { GameId } from './types';

export type Skill = 'Colors' | 'Focus' | 'Math' | 'Memory' | 'Logic';

export interface GameDefinition {
  id: GameId;
  name: string;
  tagline: string;
  skill: Skill;
  hue: Hue;
  /** Three short "how to play" steps shown before every game. */
  howToPlay: [string, string, string];
  /** Optional extra tip shown on the intro screen. */
  tip?: string;
}

export const GAMES: readonly GameDefinition[] = [
  {
    id: 'color-match',
    name: 'Hue Hunt',
    tagline: 'Spot the right color',
    skill: 'Colors',
    hue: 'coral',
    howToPlay: [
      'Look at the color (or color name) Mo shows you.',
      'Tap the answer that matches it.',
      'Get answers in a row for bonus points!',
    ],
    tip: 'Turn on Color helper symbols in Settings to add a shape to every color.',
  },
  {
    id: 'stroop',
    name: 'Ink Trick',
    tagline: 'Read the ink, not the word',
    skill: 'Focus',
    hue: 'lavender',
    howToPlay: [
      'A color word appears in a colored ink.',
      'Tap the color of the INK — not what the word says.',
      'On Hard, Mo sometimes flips the rule. Read the question!',
    ],
  },
  {
    id: 'math-rush',
    name: 'Sum Sprint',
    tagline: 'Quick sums against the clock',
    skill: 'Math',
    hue: 'sky',
    howToPlay: [
      'Solve the sum on the card.',
      'Tap the right answer from four choices.',
      'Sums get trickier as you get better.',
    ],
  },
  {
    id: 'color-math',
    name: 'Rainbow Math',
    tagline: 'Solve the sum in the right color',
    skill: 'Math',
    hue: 'sunshine',
    howToPlay: [
      'Several sums appear on colored cards.',
      'Mo asks for one color — solve only that sum.',
      'Watch out: the other answers are there to trick you!',
    ],
  },
  {
    id: 'number-memory',
    name: 'Digit Vault',
    tagline: 'Remember the number',
    skill: 'Memory',
    hue: 'mint',
    howToPlay: [
      'A number appears for a few seconds.',
      'When it hides, type it back in the same order.',
      'Each correct answer makes the next number one digit longer.',
    ],
  },
  {
    id: 'pattern-logic',
    name: 'Pattern Path',
    tagline: 'Find the missing number',
    skill: 'Logic',
    hue: 'grape',
    howToPlay: [
      'Look at the row of numbers and find the rule.',
      'Tap the number that fills the gap.',
      'After each answer, Mo shows you the rule.',
    ],
  },
  {
    id: 'reaction-rush',
    name: 'Star Snap',
    tagline: 'Remember where the stars shine',
    skill: 'Memory',
    hue: 'peach',
    howToPlay: [
      'Stars light up in the sky, then hide.',
      'Tap every tile where a star was.',
      'Higher skies add decoy clouds, stars you must tap in order, and drifting fog!',
    ],
  },
];

export const GAME_IDS = GAMES.map((g) => g.id);

export function getGame(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}

export function isGameId(id: string): id is GameId {
  return GAMES.some((g) => g.id === id);
}
