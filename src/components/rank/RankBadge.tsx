import { Brain, Crown, Gem, Rocket, Star, Zap, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { RankId } from '@/match/mmr';
import { colors } from '@/theme/tokens';

/** Every rank has its own picture as well as its own color, so color is never the only clue. */
export const RANK_LOOK: Record<RankId, { base: string; soft: string; deep: string; icon: LucideIcon }> = {
  bronze: { base: '#E0A06C', soft: '#FBEEE2', deep: '#854A1E', icon: Brain },
  silver: { base: '#BCC6D8', soft: '#EFF2F7', deep: '#475569', icon: Zap },
  gold: { base: '#FCD34D', soft: '#FFF6D6', deep: '#92400E', icon: Star },
  crystal: { base: '#67DDEB', soft: '#E1F9FC', deep: '#0E6674', icon: Gem },
  cosmic: { base: '#A78BFA', soft: '#F2EDFF', deep: '#6D28D9', icon: Rocket },
  legend: { base: '#FB7185', soft: '#FFE9ED', deep: '#BE123C', icon: Crown },
};

const SHIELD = 'M24 3 L43 9.5 V24 C43 35 34.5 42 24 45.5 C13.5 42 5 35 5 24 V9.5 Z';
const SHINE = 'M24 3 L5 9.5 V24 C5 35 13.5 42 24 45.5 Z';

/** A shield for one rank. `later` is a rank still to come. Only a picture: name the rank beside it. */
export function RankBadge({ rank, size = 48, later = false }: { rank: RankId; size?: number; later?: boolean }) {
  const { base, deep, icon: Icon } = RANK_LOOK[rank];
  return (
    <View
      style={[styles.badge, { width: size, height: size }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
        <Path
          d={SHIELD}
          fill={later ? colors.surfaceMuted : base}
          stroke={later ? colors.border : deep}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {later ? null : <Path d={SHINE} fill="#FFFFFF" opacity={0.28} />}
      </Svg>
      {/* In its own view, so that it's drawn over the shield on every platform. */}
      <View>
        <Icon
          size={size * 0.44}
          color={later ? colors.textMuted : deep}
          fill={later || rank === 'bronze' ? 'none' : '#FFFFFF'}
          strokeWidth={2.4}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});
