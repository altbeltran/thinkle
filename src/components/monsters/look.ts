import { Crown, Diamond, Gem, Leaf, type LucideIcon } from 'lucide-react-native';

import type { Skill } from '@/games/registry';
import type { Rarity } from '@/monsters/collection';
import type { Hue } from '@/theme/tokens';

/** The color behind a creature, by the skill it likes. */
export const SKILL_HUE: Record<Skill, Hue> = {
  Colors: 'coral',
  Focus: 'lavender',
  Math: 'sky',
  Memory: 'mint',
  Logic: 'peach',
};

export const RARITY_LOOK: Record<Rarity, { name: string; icon: LucideIcon }> = {
  common: { name: 'Common', icon: Leaf },
  rare: { name: 'Rare', icon: Diamond },
  epic: { name: 'Epic', icon: Gem },
  legendary: { name: 'Legendary', icon: Crown },
};
