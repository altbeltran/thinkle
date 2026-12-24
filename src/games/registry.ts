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
    tagline: 'Pop the right bubbles',
    skill: 'Colors',
    hue: 'coral',
    howToPlay: [
      'See what Mo asks for.',
      'Pop the bubble that fits.',
      'Later you pop them all, avoid colors and mix paints!',
    ],
    tip: 'Color helper in Settings adds a shape to every color.',
  },
  {
    id: 'stroop',
    name: 'Ink Trick',
    tagline: 'Pick the right paint pot',
    skill: 'Focus',
    hue: 'lavender',
    howToPlay: [
      'A color word appears in a colored ink.',
      'Drag it to the pot named after its INK, or tap the pot.',
      'Read the question: the rule changes, and paint can lie!',
    ],
  },
  {
    id: 'math-rush',
    name: 'Sum Sprint',
    tagline: 'Fill the gap on the board',
    skill: 'Math',
    hue: 'sky',
    howToPlay: [
      'Look at the sum on the stadium board.',
      'Tap the tile that belongs in the empty spot.',
      'Later you find missing numbers, signs and pairs!',
    ],
  },
  {
    id: 'color-math',
    name: 'Rainbow Math',
    tagline: 'Do sums with paint',
    skill: 'Math',
    hue: 'sunshine',
    howToPlay: [
      'Cards: solve only the sum in the color Mo asks for.',
      'Color code: add up what the paints are worth.',
      'Jar: pour drops until the paint reaches the goal line.',
    ],
  },
  {
    id: 'number-memory',
    name: 'Digit Vault',
    tagline: 'Crack the vault lock by lock',
    skill: 'Memory',
    hue: 'mint',
    howToPlay: [
      'A code appears for a few seconds. Remember it!',
      'Type it in. Every right digit opens a lock.',
      'A spare key forgives one slip. Some codes go backwards!',
    ],
  },
  {
    id: 'pattern-logic',
    name: 'Pattern Path',
    tagline: 'Help Mo cross the river',
    skill: 'Logic',
    hue: 'grape',
    howToPlay: [
      'Follow the stepping stones and find the rule.',
      'Put in the missing stone, or tap the one that is wrong.',
      'Mo hops across, and you see the rule.',
    ],
  },
  {
    id: 'reaction-rush',
    name: 'Star Snap',
    tagline: 'Draw the constellation',
    skill: 'Memory',
    hue: 'peach',
    howToPlay: [
      'Stars light up in the sky, then hide.',
      'Tap where the stars were to draw your constellation.',
      'Later: clouds, stars in order, fog and a turning sky!',
    ],
  },
];

export const GAME_IDS = GAMES.map((g) => g.id);

export function getGame(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}

export function randomGameId(): GameId {
  return GAMES[Math.floor(Math.random() * GAMES.length)].id;
}

export function isGameId(id: string): id is GameId {
  return GAMES.some((g) => g.id === id);
}
