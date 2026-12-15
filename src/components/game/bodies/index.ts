import type { ComponentType } from 'react';

import type { GameId } from '@/games/types';
import type { GameBodyProps } from '../types';
import { ColorMathBody } from './ColorMathBody';
import { ColorMatchBody } from './ColorMatchBody';
import { MathRushBody } from './MathRushBody';
import { NumberMemoryBody } from './NumberMemoryBody';
import { PatternBody } from './PatternBody';
import { ReactionBody } from './ReactionBody';
import { StroopBody } from './StroopBody';

/** The play area for each game, shared by free play, story battles and duels. */
export const GAME_BODIES: Record<GameId, ComponentType<GameBodyProps>> = {
  'color-match': ColorMatchBody,
  stroop: StroopBody,
  'math-rush': MathRushBody,
  'color-math': ColorMathBody,
  'number-memory': NumberMemoryBody,
  'pattern-logic': PatternBody,
  'reaction-rush': ReactionBody,
};
