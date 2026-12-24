import { router } from 'expo-router';
import { ArrowLeft, Check, Lock } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ABILITY_LOOK } from '@/components/abilityLook';
import { StudentFace } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PopIn } from '@/components/ui/PopIn';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { goHome } from '@/lib/navigation';
import { LEVEL_REWARDS, nextReward } from '@/progression/abilities';
import { levelFromXp, xpToReach } from '@/progression/levels';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

/** The level road: every reward, what it does, and how close the next one is. */
export default function Rewards() {
  const xp = useProgress((s) => s.xp);
  const level = levelFromXp(xp);
  const next = nextReward(level.level);
  const unlockedCount = LEVEL_REWARDS.filter((r) => r.level <= level.level).length;

  return (
    <Screen contentStyle={{ gap: spacing.md }}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : goHome())}
          hitSlop={6}
          style={styles.round}>
          <ArrowLeft size={24} color={colors.text} strokeWidth={2.6} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
            {`${unlockedCount} of ${LEVEL_REWARDS.length} unlocked`}
          </AppText>
          <AppText variant="title">Level rewards</AppText>
        </View>
      </View>

      <Card hue="lavender" tone="tint" style={styles.levelCard}>
        <StudentFace mood="excited" size={64} background={palette.sky.soft} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
            {`Level ${level.level} · ${level.title}`}
          </AppText>
          <ProgressBar value={level.progress} height={10} label={`Level ${level.level} progress`} />
          <AppText variant="caption" color={colors.textMuted}>
            {next
              ? `${xpToReach(next.level) - xp} XP to unlock ${next.title} at level ${next.level}`
              : 'Every reward unlocked — you have the full toolkit!'}
          </AppText>
        </View>
      </Card>

      <AppText variant="caption" color={colors.textMuted}>
        Abilities work in Rush rounds and recharge every round. Tap their buttons beside the time bar while you play.
      </AppText>

      <View style={{ gap: spacing.xs }}>
        {LEVEL_REWARDS.map((r, i) => {
          const owned = r.level <= level.level;
          const upNext = r === next;
          const look = ABILITY_LOOK[r.ability];
          const h = palette[look.hue];
          const Icon = look.icon;
          return (
            <PopIn key={r.level} delay={i * 40}>
              <View
                style={[
                  styles.row,
                  owned
                    ? { backgroundColor: h.soft, borderColor: h.base }
                    : upNext
                      ? { backgroundColor: colors.surface, borderColor: h.base, borderStyle: 'dashed' }
                      : styles.locked,
                ]}
                accessible
                accessibilityLabel={`Level ${r.level}: ${r.title}${r.upgrade ? ' upgrade' : ''}. ${r.description} ${
                  owned ? 'Unlocked.' : upNext ? 'Up next.' : 'Locked.'
                }`}>
                <View style={[styles.lv, { backgroundColor: owned ? h.deep : colors.surfaceMuted }]}>
                  <AppText
                    variant="caption"
                    color={owned ? '#FFFFFF' : colors.textMuted}
                    style={{ fontFamily: fonts.black, fontSize: 10, lineHeight: 12 }}>
                    LV
                  </AppText>
                  <AppText
                    variant="label"
                    color={owned ? '#FFFFFF' : colors.textMuted}
                    style={{ fontFamily: fonts.black, lineHeight: 18 }}>
                    {r.level}
                  </AppText>
                </View>
                <View style={[styles.icon, { backgroundColor: owned ? colors.surface : colors.surfaceMuted }]}>
                  <Icon size={20} color={owned || upNext ? h.deep : colors.textMuted} strokeWidth={2.4} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 }}>
                    <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
                      {r.title}
                    </AppText>
                    {r.upgrade ? (
                      <View style={[styles.tag, { backgroundColor: owned ? colors.surface : colors.surfaceMuted }]}>
                        <AppText variant="caption" color={h.deep} style={styles.tagText}>
                          UPGRADE
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="caption" color={colors.textMuted} style={{ lineHeight: 16 }}>
                    {r.description}
                  </AppText>
                </View>
                {owned ? (
                  <Check size={20} color={colors.success} strokeWidth={3} />
                ) : (
                  <Lock size={18} color={colors.textMuted} />
                )}
              </View>
            </PopIn>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderRadius: radius.lg,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  locked: { backgroundColor: colors.surface, borderColor: colors.border, opacity: 0.7 },
  lv: { width: 38, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tag: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill },
  tagText: { fontFamily: fonts.black, fontSize: 9, lineHeight: 12 },
});
