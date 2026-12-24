import { ChevronsUp } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { useReduceMotion } from '@/hooks/useMotion';
import { rankFor } from '@/match/mmr';
import type { MatchResult } from '@/match/protocol';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { RankBadge } from './RankBadge';
import { RankBar, mmrText, toNextRank } from './RankCard';

/** What the match did to your MMR. Says plainly when it went down, and always what's still yours. */
export function MmrResult({ result }: { result: MatchResult }) {
  const reduceMotion = useReduceMotion();
  const { from, to, counted } = result.mmr;
  const change = to - from;
  const rank = rankFor(to);
  const rankedUp = rank !== rankFor(from);

  const headline = change === 0 ? mmrText(to) : `${change > 0 ? '+' : '−'}${Math.abs(change)} MMR`;
  const note = !counted
    ? 'Just for fun: you two have played all your counted matches for today.'
    : change === 0
      ? `No MMR lost. ${toNextRank(to)}`
      : change < 0
        ? `Still ${rank.name}. ${toNextRank(to)}`
        : toNextRank(to);

  return (
    <Card style={{ gap: spacing.sm }}>
      {rankedUp ? (
        <View style={styles.rankUp} accessibilityLiveRegion="polite">
          <ChevronsUp size={18} color={palette.sunshine.deep} strokeWidth={3} />
          <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
            {`New rank: ${rank.name}!`}
          </AppText>
        </View>
      ) : null}
      <View style={styles.row}>
        <Animated.View entering={rankedUp && !reduceMotion ? ZoomIn.delay(350).springify() : undefined}>
          <RankBadge rank={rank.id} size={rankedUp ? 76 : 56} />
        </Animated.View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.between}>
            <AppText variant="heading" style={{ fontFamily: fonts.black }}>
              {headline}
            </AppText>
            {change === 0 ? null : (
              <AppText variant="label" color={colors.textMuted}>
                {mmrText(to)}
              </AppText>
            )}
          </View>
          <RankBar mmr={to} />
          <AppText variant="caption" color={colors.textMuted}>
            {note}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  rankUp: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: palette.sunshine.base,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
});
