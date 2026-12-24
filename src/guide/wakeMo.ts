import type { ColorSymbol } from '@/games/colors';

/**
 * Three tiny puzzles that lift the fog from Mo. They show new players how every game works: look, think, tap.
 * There is no clock and no score, and a wrong tile only steps aside.
 */
export interface WakeOption {
  /** What the tile says, or what a screen reader calls its picture. */
  label: string;
  shape?: { symbol: ColorSymbol; color: string };
}

export interface WakePuzzle {
  ask: string;
  /** A row of pictures to continue. The last place is the question. */
  row?: readonly WakeOption[];
  options: readonly WakeOption[];
  /** Which option is right. */
  answer: number;
  /** What happens to Mo when it is solved. */
  after: string;
}

const star: WakeOption = { label: 'Yellow star', shape: { symbol: 'star', color: '#FCD34D' } };
const heart: WakeOption = { label: 'Red heart', shape: { symbol: 'heart', color: '#FB7185' } };
const circle: WakeOption = { label: 'Blue circle', shape: { symbol: 'circle', color: '#60A5FA' } };
const number = (n: number): WakeOption => ({ label: String(n) });

export const WAKE_PUZZLES: readonly WakePuzzle[] = [
  { ask: 'Tap the yellow star', options: [heart, star, circle], answer: 1, after: 'The fog is lifting!' },
  { ask: '2 + 1 = ?', options: [number(3), number(5), number(2)], answer: 0, after: 'Mo moved! Keep going!' },
  {
    ask: 'What comes next?',
    row: [circle, heart, circle, heart],
    options: [star, heart, circle],
    answer: 2,
    after: 'Mo is waking up!',
  },
];
