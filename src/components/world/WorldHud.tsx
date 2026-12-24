import { router } from 'expo-router';
import { Flame, Settings, Star } from 'lucide-react-native';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { RankChip } from '@/components/rank/RankChip';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Chunky } from '@/components/ui/Chunky';
import { tapFeedback } from '@/lib/feedback';
import { activeStreak, dateKey } from '@/progression/daily';
import { levelFromXp } from '@/progression/levels';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { useWorld } from '@/store/world';
import { colors, fonts, maxContentWidth, palette, radius, shadows, spacing } from '@/theme/tokens';
import { RESOURCES, type ResourceId } from '@/world/resources';
import { RESOURCE_ROW, ResourceChip } from './ResourceChip';

/** Height of the row with your level and MMR. */
const ROW = 48;
/** What the MMR badge and the gear take from the top row, with the gaps beside them. */
const BESIDE_LEVEL = 160;
/** Everything at the top of the village, without the phone's own bar. */
export const HUD_HEIGHT = spacing.xs + ROW + spacing.xs + RESOURCE_ROW;

/** The top of the village: level, MMR, streak and settings, then what you have to build with. */
export function WorldHud({ awake, onResource }: { awake: boolean; onResource: (id: ResourceId) => void }) {
  const { width } = useWindowDimensions();
  const xp = useProgress((s) => s.xp);
  const days = useProgress((s) => s.streak);
  const showStreaks = useSettings((s) => s.showStreaks);
  const wallet = useWorld((s) => s.wallet);
  const level = levelFromXp(xp);
  const streak = showStreaks ? activeStreak(days, dateKey(new Date())) : 0;
  // The level bar fills whatever is left of the row. With little left, only its star stays.
  const streakRoom = streak > 0 ? 58 + 10 * String(streak).length : 0;
  const room = Math.min(width, maxContentWidth) - 2 * spacing.md - BESIDE_LEVEL - streakRoom;
  const roomForBar = room >= 96;

  return (
    <View style={styles.hud} pointerEvents="box-none">
      <View style={[styles.row, roomForBar ? null : { gap: spacing.xxs }]} pointerEvents="box-none">
        <Bouncy
          scaleTo={0.92}
          accessibilityRole="button"
          accessibilityLabel={`Level ${level.level}, ${level.title}. ${level.xpToNext} XP to level ${level.level + 1}.`}
          accessibilityHint="Opens your level rewards"
          onPress={() => {
            tapFeedback();
            router.push('/rewards');
          }}
          style={[styles.level, roomForBar ? styles.levelWide : null]}>
          {roomForBar ? (
            <View style={[styles.levelBar, shadows.soft]}>
              <View style={styles.levelTrack}>
                <View style={[styles.levelFill, { width: `${Math.round(level.progress * 100)}%` }]} />
              </View>
              <AppText variant="caption" numberOfLines={1} style={styles.levelText}>
                {room >= 152
                  ? `${level.xpToNext.toLocaleString('en-US')} XP to go`
                  : `${Math.floor(level.progress * 100)}%`}
              </AppText>
            </View>
          ) : null}
          <View style={styles.levelStar}>
            <Star size={ROW} color={palette.sunshine.deep} fill={palette.sunshine.base} strokeWidth={1.6} />
            <AppText variant="label" style={styles.levelNumber}>
              {level.level}
            </AppText>
          </View>
        </Bouncy>
        <RankChip />
        {streak > 0 ? (
          <View style={[styles.streak, shadows.soft]} accessible accessibilityLabel={`${streak} day streak`}>
            <Flame size={20} color={palette.peach.deep} fill={palette.peach.base} strokeWidth={2.4} />
            <AppText variant="subheading" color={palette.peach.deep} style={{ fontFamily: fonts.black }}>
              {streak}
            </AppText>
          </View>
        ) : null}
        <Chunky
          color={colors.surface}
          edge={colors.border}
          outline={colors.border}
          depth={4}
          corner={16}
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          faceStyle={styles.gear}>
          <Settings size={22} color={colors.text} strokeWidth={2.4} />
        </Chunky>
      </View>

      <View style={styles.resources} pointerEvents="box-none">
        {RESOURCES.map((r) => (
          <ResourceChip
            key={r.id}
            id={r.id}
            amount={wallet[r.id]}
            awake={awake}
            tight={width < 380}
            onPress={() => onResource(r.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hud: { gap: spacing.xs, paddingTop: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, height: ROW },
  level: { width: ROW, height: ROW, justifyContent: 'center', marginRight: 'auto' },
  levelWide: { width: 'auto', flex: 1, marginRight: 0 },
  // The bar tucks in behind the star.
  levelBar: {
    height: 38,
    marginLeft: 24,
    paddingLeft: 28,
    paddingRight: 10,
    gap: 3,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: palette.sunshine.base,
    borderRadius: radius.pill,
  },
  levelTrack: { height: 8, borderRadius: 4, backgroundColor: palette.lavender.soft, overflow: 'hidden' },
  levelFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
  levelText: { fontFamily: fonts.black, fontSize: 12, lineHeight: 14 },
  levelStar: {
    position: 'absolute',
    left: 0,
    width: ROW,
    height: ROW,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNumber: { position: 'absolute', fontFamily: fonts.black, paddingTop: 3 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: palette.peach.base,
  },
  gear: { width: 42, height: 40, alignItems: 'center', justifyContent: 'center' },
  resources: { flexDirection: 'row', gap: 6 },
});
