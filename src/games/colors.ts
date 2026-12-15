import type { Difficulty } from './types';

/**
 * Colors used as *content* in the color games. They are shown on the dark "stage"
 * surface, where every one of them keeps strong contrast. Each color has a helper
 * symbol that can be switched on in Settings so color is never the only cue.
 */
export type ColorSymbol = 'circle' | 'triangle' | 'star' | 'square' | 'diamond' | 'hexagon' | 'heart';

export interface GameColor {
  key: string;
  name: string;
  hex: string;
  symbol: ColorSymbol;
}

export const GAME_COLORS: readonly GameColor[] = [
  { key: 'red', name: 'Red', hex: '#FF5A5F', symbol: 'circle' },
  { key: 'blue', name: 'Blue', hex: '#4EA8FF', symbol: 'diamond' },
  { key: 'green', name: 'Green', hex: '#4ADE80', symbol: 'square' },
  { key: 'yellow', name: 'Yellow', hex: '#FFD93D', symbol: 'star' },
  { key: 'purple', name: 'Purple', hex: '#B794FF', symbol: 'hexagon' },
  { key: 'orange', name: 'Orange', hex: '#FF9F1C', symbol: 'triangle' },
  { key: 'pink', name: 'Pink', hex: '#FF7AC6', symbol: 'heart' },
] as const;

const COLOR_COUNT: Record<Difficulty, number> = { easy: 4, medium: 5, hard: 7 };

export function colorsFor(difficulty: Difficulty): GameColor[] {
  return GAME_COLORS.slice(0, COLOR_COUNT[difficulty]);
}

export function getColor(key: string): GameColor {
  const found = GAME_COLORS.find((c) => c.key === key);
  if (!found) throw new Error(`Unknown color: ${key}`);
  return found;
}
