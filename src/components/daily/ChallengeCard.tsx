import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { getGame } from '@/games/registry';
import { openGame } from '@/lib/navigation';
import { CHALLENGE_BONUS_XP, dailyChallenge, dateKey } from '@/progression/daily';
import { dailyFor } from '@/progression/profile';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { shade } from '@/theme/shade';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

/** Today's one-off challenge. */
export function ChallengeCard() {
  const profile = useProgress();
  const difficulty = useSettings((s) => s.defaultDifficulty);
  const today = dateKey(new Date());
  const challenge = dailyChallenge(today);
  const { name } = getGame(challenge.gameId)!;
  const done = dailyFor(profile, today).challengeDone;
  return (
    <Chunky
      color={colors.surface}
      edge={shade(palette.sunshine.base)}
      outline={palette.sunshine.base}
      disabled={done}
      accessibilityLabel={
        done
          ? `Daily challenge complete. ${name}. ${CHALLENGE_BONUS_XP} XP earned.`
          : `Daily challenge: ${name}. ${challenge.description}. Plus ${CHALLENGE_BONUS_XP} XP.`
      }
      onPress={() => openGame(challenge.gameId, { mode: challenge.mode, difficulty })}
      faceStyle={styles.card}>
      <GameArt id={challenge.gameId} size={46} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
          Daily challenge
        </AppText>
        <AppText variant="label" numberOfLines={2} style={{ fontFamily: fonts.heavy, lineHeight: 18 }}>
          {challenge.description}
        </AppText>
      </View>
      {done ? (
        <View style={[styles.chip, { backgroundColor: colors.successSoft }]}>
          <Check size={16} color={colors.success} strokeWidth={3} />
          <AppText variant="caption" color={palette.mint.deep} style={{ fontFamily: fonts.heavy }}>
            Done
          </AppText>
        </View>
      ) : (
        <View style={[styles.chip, { backgroundColor: palette.sunshine.deep }]}>
          <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
            {`+${CHALLENGE_BONUS_XP} XP`}
          </AppText>
        </View>
      )}
    </Chunky>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
});
