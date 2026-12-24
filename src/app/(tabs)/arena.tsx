import { router } from 'expo-router';
import { Swords, Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { OnlineButtons } from '@/components/friend/OnlineButtons';
import { MATCH_MONSTER, Student } from '@/components/Student';
import { RankCard } from '@/components/rank/RankCard';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chunky } from '@/components/ui/Chunky';
import { Screen } from '@/components/ui/Screen';
import { RIVALS } from '@/duel/rules';
import { randomGameId } from '@/games/registry';
import { MATCH_URL } from '@/online/config';
import { toughestRival } from '@/plus/access';
import { useDuel } from '@/store/duel';
import { useAccess } from '@/store/entitlements';
import { getMonster } from '@/monsters/catalog';
import { colors, fonts, palette, radius, spacing, tabBarSpace } from '@/theme/tokens';

const FIGHTER = 88;

/** Every way to compete: real people when a match server is set up, and the rival bots, which always work offline. */
export default function BattleTab() {
  const wins = useDuel((s) => s.wins);
  const rival = toughestRival(useAccess(), wins);
  const won = Object.values(wins).reduce((a, b) => a + b, 0);
  const beaten = RIVALS.filter((r) => (wins[r.id] ?? 0) > 0).length;

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      <AppText variant="title">Battle</AppText>

      <RankCard />
      {MATCH_URL ? (
        <OnlineButtons showMmr={false} />
      ) : (
        <AppText variant="label" center color={colors.textMuted}>
          Wins against real people raise your MMR. Online matches aren’t open in this version yet.
        </AppText>
      )}

      <View style={styles.ring}>
        <View style={styles.floor} />
        <View style={styles.between}>
          <AppText variant="heading" style={{ fontFamily: fonts.black }}>
            Rival bots
          </AppText>
          <View
            style={styles.chip}
            accessible
            accessibilityLabel={`${won} duel wins. ${beaten} of ${RIVALS.length} rivals beaten.`}>
            <Trophy size={15} color={palette.sunshine.deep} strokeWidth={2.8} />
            <AppText variant="caption" style={{ fontFamily: fonts.black }}>
              {`${won} ${won === 1 ? 'win' : 'wins'}`}
            </AppText>
          </View>
        </View>
        <View style={styles.faceoff} accessible accessibilityLabel={`You against ${rival.name}, ${rival.title}`}>
          <View style={styles.actor}>
            <Student mood="excited" size={Math.round(FIGHTER * MATCH_MONSTER)} />
          </View>
          <View style={styles.vs}>
            <AppText variant="heading" color={palette.coral.deep} style={{ fontFamily: fonts.black }}>
              VS
            </AppText>
          </View>
          <View style={styles.actor}>
            <Monster monster={getMonster(rival.monsterId)} mood="freed" size={FIGHTER} friendly />
          </View>
        </View>
        <Chunky
          color={palette.coral.deep}
          depth={6}
          accessibilityLabel={`Duel ${rival.name}, ${rival.title}`}
          accessibilityHint="A random game, after a short countdown"
          onPress={() =>
            router.push({
              pathname: '/duel/[rival]',
              params: { rival: rival.id, game: randomGameId(), autostart: '1' },
            })
          }
          faceStyle={styles.duel}>
          <Swords size={24} color="#FFFFFF" strokeWidth={2.6} />
          <AppText variant="heading" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
            {`Duel ${rival.name}`}
          </AppText>
        </Chunky>
        <Button
          label="Choose a rival or game"
          variant="secondary"
          size="md"
          onPress={() => router.push('/rivals')}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ring: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: palette.coral.soft,
    borderRadius: radius.xl,
    borderWidth: 3,
    borderColor: palette.coral.base,
    overflow: 'hidden',
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '52%',
    backgroundColor: palette.coral.base + '55',
  },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  faceoff: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  actor: { flex: 1, alignItems: 'center' },
  vs: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: palette.coral.base,
  },
  duel: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
