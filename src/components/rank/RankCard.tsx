import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RANKS, START_MMR, nextRank, rankFor, rankProgress } from '@/match/mmr';
import { useOnline } from '@/store/online';
import { colors, fonts, spacing } from '@/theme/tokens';
import { RANK_LOOK, RankBadge } from './RankBadge';

export const mmrText = (mmr: number) => `${mmr.toLocaleString('en-US')} MMR`;

/** "85 to Silver Brain", or a cheer at the top. */
export function toNextRank(mmr: number): string {
  const next = nextRank(mmr);
  return next ? `${next.from - mmr} to ${next.name}` : 'You’re at the top rank!';
}

export function RankBar({ mmr }: { mmr: number }) {
  const rank = rankFor(mmr);
  return <ProgressBar value={rankProgress(mmr)} color={RANK_LOOK[rank.id].base} label={`${rank.name} progress`} />;
}

/** Your rank and MMR, and every rank there is to climb. */
export function RankCard({ ladder = true }: { ladder?: boolean }) {
  const rating = useOnline((s) => s.rating);
  const mmr = rating?.mmr ?? START_MMR;
  const rank = rankFor(mmr);
  const at = RANKS.indexOf(rank);
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={styles.row}>
        <RankBadge rank={rank.id} size={60} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.between}>
            <AppText variant="heading" style={{ fontFamily: fonts.black }}>
              {rank.name}
            </AppText>
            <AppText variant="label" color={RANK_LOOK[rank.id].deep} style={{ fontFamily: fonts.black }}>
              {mmrText(mmr)}
            </AppText>
          </View>
          <RankBar mmr={mmr} />
          <View style={styles.between}>
            <AppText variant="caption" color={colors.textMuted}>
              {toNextRank(mmr)}
            </AppText>
            {rating?.wins ? (
              <AppText variant="caption" color={colors.textMuted}>
                {rating.wins === 1 ? '1 win' : `${rating.wins.toLocaleString('en-US')} wins`}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>
      {ladder ? (
        <View
          style={styles.ladder}
          accessible
          accessibilityLabel={`Rank ${at + 1} of ${RANKS.length}. All ranks: ${RANKS.map((r) => `${r.name} from ${r.from}`).join(', ')}`}>
          {RANKS.map((r, i) => (
            <View key={r.id} style={styles.step}>
              <RankBadge rank={r.id} size={i === at ? 38 : 32} later={i > at} />
              <AppText variant="caption" color={i === at ? colors.text : colors.textMuted} style={styles.stepText}>
                {r.from}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
  ladder: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  step: { alignItems: 'center', gap: 2 },
  stepText: { fontFamily: fonts.heavy, fontSize: 12, lineHeight: 15 },
});
