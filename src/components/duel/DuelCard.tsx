import { router } from 'expo-router';
import { ChevronRight, Swords } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/Mascot';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Card } from '@/components/ui/Card';
import { RIVALS, isRivalUnlocked } from '@/duel/rules';
import { useDuel } from '@/store/duel';
import { getMonster } from '@/story/chapters';
import { colors, fonts, palette, spacing } from '@/theme/tokens';

/** Slim Duel banner (Games tab): shows the toughest rival you can challenge right now. */
export function DuelCard() {
  const wins = useDuel((s) => s.wins);
  const open = RIVALS.filter((r) => isRivalUnlocked(r.id, wins));
  const rival = open[open.length - 1];
  const totalWins = Object.values(wins).reduce((a, b) => a + b, 0);
  const beatAll = RIVALS.every((r) => (wins[r.id] ?? 0) > 0);

  return (
    <Bouncy
      accessibilityRole="button"
      accessibilityLabel={`Duel a rival bot. Next rival: ${rival.name}, ${rival.title}. ${totalWins} duel wins.`}
      onPress={() => router.push('/rivals')}
      scaleTo={0.97}>
      <Card hue="coral" tone="tint" style={styles.card}>
        <View style={styles.versus} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Mascot mood="excited" size={40} animated={false} />
          <Swords size={14} color={palette.coral.deep} />
          <Monster monster={getMonster(rival.monsterId)} mood="freed" size={40} animated={false} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" numberOfLines={1} style={{ fontFamily: fonts.black }}>
            {beatAll ? 'Duel · you beat every rival!' : 'Duel a rival bot'}
          </AppText>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {`Next rival: ${rival.name} (${rival.title})`}
          </AppText>
        </View>
        <View style={styles.go}>
          <ChevronRight size={16} color="#FFFFFF" strokeWidth={3} />
        </View>
      </Card>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  go: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.coral.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  versus: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
