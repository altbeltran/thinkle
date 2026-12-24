import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { AppText } from '@/components/ui/AppText';
import { getGame } from '@/games/registry';
import type { GameMode } from '@/games/types';
import type { HistoryEntry } from '@/progression/profile';
import { colors, fonts, palette, spacing } from '@/theme/tokens';

const DIFFICULTY_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;
const MODE_LABEL: Record<GameMode, string> = {
  timed30: '30s',
  timed60: '60s',
  rush: 'Rush',
  practice: 'Practice',
  story: 'Story',
  duel: 'Duel',
};

/** One finished round in a history list. */
export function RoundRow({ round }: { round: HistoryEntry }) {
  const when = new Date(round.finishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <View style={styles.row}>
      <GameArt id={round.gameId} size={36} />
      <View style={{ flex: 1 }}>
        <AppText variant="label">{getGame(round.gameId)!.name}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {`${MODE_LABEL[round.mode]} · ${DIFFICULTY_LABEL[round.difficulty]} · ${when}`}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <AppText variant="label" style={{ fontFamily: fonts.black }}>
          {round.score}
        </AppText>
        <AppText variant="caption" color={palette.lavender.deep}>
          +{round.xp} XP
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
