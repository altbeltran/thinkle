import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { tapFeedback } from '@/lib/feedback';
import { START_MMR, rankFor } from '@/match/mmr';
import { MATCH_URL } from '@/online/config';
import { useOnline } from '@/store/online';
import { colors, fonts, radius, shadows } from '@/theme/tokens';
import { mmrText, toNextRank } from './RankCard';
import { RANK_LOOK, RankBadge } from './RankBadge';

const BADGE = 46;

/**
 * Your rank and MMR, small enough for the top of the village. Opens Quick match, or Battle in
 * builds without a match server, where every rank is shown too.
 */
export function RankChip() {
  const mmr = useOnline((s) => s.rating?.mmr ?? START_MMR);
  const rank = rankFor(mmr);
  const look = RANK_LOOK[rank.id];
  return (
    <Bouncy
      scaleTo={0.92}
      accessibilityRole="button"
      accessibilityLabel={`${rank.name}, ${mmrText(mmr)}. ${toNextRank(mmr)}`}
      accessibilityHint={MATCH_URL ? 'Opens Quick match and all the ranks' : 'Opens Battle and all the ranks'}
      onPress={() => {
        tapFeedback();
        if (MATCH_URL) router.push('/quick');
        else router.navigate('/arena');
      }}
      style={styles.chip}>
      <View style={[styles.pill, shadows.soft, { borderColor: look.base }]}>
        <AppText variant="label" numberOfLines={1} style={styles.number}>
          {mmr.toLocaleString('en-US')}
        </AppText>
        <AppText variant="caption" color={look.deep} style={styles.unit}>
          MMR
        </AppText>
      </View>
      <View style={styles.badge}>
        <RankBadge rank={rank.id} size={BADGE} />
      </View>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  chip: { height: BADGE, justifyContent: 'center' },
  // The pill tucks in behind the badge, like the level bar behind its star.
  pill: {
    height: 38,
    marginLeft: 20,
    paddingLeft: 27,
    paddingRight: 10,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderRadius: radius.pill,
  },
  number: { fontFamily: fonts.black, fontSize: 15, lineHeight: 17 },
  unit: { fontFamily: fonts.black, fontSize: 11, lineHeight: 13 },
  badge: { position: 'absolute', left: 0 },
});
