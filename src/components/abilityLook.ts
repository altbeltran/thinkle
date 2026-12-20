import { AlarmClockPlus, Rocket, Shield, Snowflake, Sparkles, Turtle, type LucideIcon } from 'lucide-react-native';

import type { AbilityId } from '@/progression/abilities';
import type { Hue } from '@/theme/tokens';

/** Icon and color for each level-reward ability, shared by the rewards road and level-up card. */
export const ABILITY_LOOK: Record<AbilityId, { icon: LucideIcon; hue: Hue }> = {
  boost: { icon: AlarmClockPlus, hue: 'mint' },
  shield: { icon: Shield, hue: 'coral' },
  freeze: { icon: Snowflake, hue: 'sky' },
  calm: { icon: Turtle, hue: 'grape' },
  golden: { icon: Sparkles, hue: 'sunshine' },
  headStart: { icon: Rocket, hue: 'peach' },
};
