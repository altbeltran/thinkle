import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { Chapter } from '@/story/chapters';
import { storyGoal } from '@/story/goal';
import type { StarMap } from '@/story/rules';
import { fonts, palette, radius, spacing } from '@/theme/tokens';
import { KeyTrail } from './KeyTrail';

/** What the story is about, how far you are, and what to do next. */
export function GoalPanel({ stars, onPick }: { stars: StarMap; onPick?: (land: Chapter) => void }) {
  const goal = storyGoal(stars);
  const narrow = useWindowDimensions().width < 350;
  return (
    <View style={styles.panel}>
      <KeyTrail stars={stars} onPick={onPick} />
      <View style={styles.line}>
        <AppText variant="label" color="#FFFFFF" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.black }}>
          {goal ? `Goal: ${goal.land.goal}` : 'You saved the kingdom!'}
        </AppText>
        {goal ? (
          <AppText variant="caption" color={palette.sunshine.base} style={{ fontFamily: fonts.black }}>
            {goal.left === 1 ? 'Last level!' : `${goal.left} ${narrow ? '' : 'levels '}to go`}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radius.lg,
    backgroundColor: palette.grape.deep,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
