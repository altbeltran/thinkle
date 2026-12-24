import { router, useLocalSearchParams } from 'expo-router';
import {
  Award,
  CalendarCheck,
  ChartColumn,
  Flame,
  Gamepad2,
  Gift,
  Map,
  Settings,
  Shirt,
  Sparkles,
  Swords,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AchievementBadge } from '@/components/AchievementBadge';
import { GameArt } from '@/components/game/GameArt';
import { StudentFace } from '@/components/Student';
import { RoundRow } from '@/components/RoundRow';
import { StatTile } from '@/components/StatTile';
import { RankCard } from '@/components/rank/RankCard';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Card } from '@/components/ui/Card';
import { Chunky } from '@/components/ui/Chunky';
import { LinkRow } from '@/components/ui/LinkRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { GAMES } from '@/games/registry';
import { accuracy } from '@/games/scoring';
import { ACHIEVEMENTS } from '@/progression/achievements';
import { activeStreak, dateKey, shiftDateKey } from '@/progression/daily';
import { levelFromXp } from '@/progression/levels';
import { countedLands } from '@/plus/access';
import { useDuel } from '@/store/duel';
import { useAccess } from '@/store/entitlements';
import { useOnline } from '@/store/online';
import { useProgress } from '@/store/progress';
import { useStory } from '@/store/story';
import { totalStars } from '@/story/rules';
import { useSettings } from '@/store/settings';
import { colors, fonts, palette, radius, spacing, tabBarSpace } from '@/theme/tokens';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
// Rush is the one timed mode now; old 30s/60s bests stay saved but aren't shown.
const BEST_MODES = [['rush', 'Rush best']] as const;

const SECTIONS = ['overview', 'bests', 'badges', 'history'] as const;
type Section = (typeof SECTIONS)[number];

export default function ProfileTab() {
  const p = useProgress();
  const narrow = useWindowDimensions().width < 350;
  // Kept in the address, so the Hall of Legends can open your badges directly.
  const asked = useLocalSearchParams<{ section?: string }>().section;
  const section = SECTIONS.find((s) => s === asked) ?? 'overview';
  const [badgeId, setBadgeId] = useState<string | null>(null);
  const showStreaks = useSettings((s) => s.showStreaks);
  const level = levelFromXp(p.xp);
  const today = dateKey(new Date());
  const unlockedCount = ACHIEVEMENTS.filter((a) => p.unlocked[a.id]).length;
  const access = useAccess();
  const stars = totalStars(
    useStory((s) => s.stars),
    countedLands(access),
  );
  const onlineMatches = useOnline((s) => s.rating?.played ?? 0);
  const duelWins = Object.values(useDuel((s) => s.wins)).reduce((a, b) => a + b, 0);

  const week = Array.from({ length: 7 }, (_, i) => {
    const key = shiftDateKey(today, i - 6);
    const [y, m, d] = key.split('-').map(Number);
    return {
      key,
      xp: p.dailyXp[key] ?? 0,
      letter: DAY_LETTERS[new Date(y, m - 1, d).getDay()],
      isToday: key === today,
    };
  });
  const maxXp = Math.max(50, ...week.map((d) => d.xp));
  const weekTotal = week.reduce((a, d) => a + d.xp, 0);

  const selectedBadge = ACHIEVEMENTS.find((a) => a.id === badgeId) ?? null;

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      <View style={styles.header}>
        <AppText variant="title" style={{ flex: 1 }}>
          Profile
        </AppText>
        <Chunky
          color={palette.sunshine.base}
          depth={4}
          corner={16}
          accessibilityLabel="Your look"
          onPress={() => router.push('/wardrobe')}
          faceStyle={styles.headerButton}>
          <Shirt size={22} color={colors.text} strokeWidth={2.5} />
        </Chunky>
        <Chunky
          color={colors.surface}
          edge={colors.border}
          outline={colors.border}
          depth={4}
          corner={16}
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          faceStyle={styles.headerButton}>
          <Settings size={22} color={colors.text} strokeWidth={2.4} />
        </Chunky>
      </View>

      {/* Level strip */}
      <Bouncy
        scaleTo={0.97}
        onPress={() => router.push('/rewards')}
        accessibilityRole="button"
        accessibilityLabel={`Level ${level.level}, ${level.title}. ${level.intoLevel} of ${level.levelSpan} XP. Open level rewards.`}
        style={[styles.levelCard, { backgroundColor: palette.lavender.soft }]}>
        <StudentFace size={60} background={palette.sky.soft} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText
            variant="subheading"
            numberOfLines={narrow ? 2 : 1}
            adjustsFontSizeToFit={!narrow}
            style={{ fontFamily: fonts.black }}>
            {`Level ${level.level} · ${level.title}`}
          </AppText>
          <ProgressBar value={level.progress} height={10} label={`Level ${level.level} progress`} />
          <AppText variant="caption" color={colors.textMuted}>
            {level.intoLevel} / {level.levelSpan} XP · {p.xp} XP total
          </AppText>
        </View>
        <View style={styles.rewardsChip}>
          <Gift size={14} color="#FFFFFF" />
          <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.heavy }}>
            Rewards
          </AppText>
        </View>
      </Bouncy>

      <Segmented<Section>
        label="Progress section"
        value={section}
        onChange={(s) => router.setParams({ section: s })}
        options={[
          { value: 'overview', label: 'Stats' },
          { value: 'bests', label: 'Bests' },
          { value: 'badges', label: 'Badges' },
          { value: 'history', label: 'History' },
        ]}
      />

      {section === 'overview' ? (
        <>
          <View style={styles.tiles}>
            <StatTile icon={Gamepad2} hue="sky" value={String(p.totalGames)} label="Games played" />
            {showStreaks ? (
              <StatTile
                icon={Flame}
                hue="peach"
                value={`${activeStreak(p.streak, today)}`}
                label={`Day streak · best ${p.streak.longest}`}
              />
            ) : (
              <StatTile icon={Sparkles} hue="peach" value={String(p.workoutsCompleted)} label="Workouts done" />
            )}
            <StatTile icon={Award} hue="sunshine" value={`${unlockedCount}/${ACHIEVEMENTS.length}`} label="Badges" />
          </View>
          <View style={styles.tiles}>
            <StatTile icon={Map} hue="coral" value={`${stars.earned}/${stars.max}`} label="Story stars" />
            <StatTile icon={Swords} hue="grape" value={String(duelWins)} label="Duel wins" />
            {showStreaks ? (
              <StatTile icon={Sparkles} hue="mint" value={String(p.workoutsCompleted)} label="Workouts done" />
            ) : (
              <StatTile icon={CalendarCheck} hue="mint" value={String(p.challengesCompleted)} label="Challenges done" />
            )}
          </View>

          {onlineMatches > 0 ? <RankCard ladder={false} /> : null}

          <Card
            style={{ gap: spacing.sm, padding: spacing.md }}
            accessible
            accessibilityLabel={`XP this week: ${weekTotal}. ${week.map((d) => `${d.key}: ${d.xp} XP`).join(', ')}`}>
            <View style={styles.rowBetween}>
              <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
                This week
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {weekTotal > 0 ? `${weekTotal} XP` : 'Play to light it up!'}
              </AppText>
            </View>
            <View style={styles.chart}>
              {week.map((d) => (
                <View key={d.key} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${Math.max(d.xp > 0 ? 8 : 0, (d.xp / maxXp) * 100)}%`,
                          backgroundColor: d.isToday ? palette.lavender.deep : palette.lavender.base,
                        },
                      ]}
                    />
                  </View>
                  <AppText
                    variant="caption"
                    color={d.isToday ? palette.lavender.deep : colors.textMuted}
                    style={{ fontFamily: d.isToday ? fonts.black : fonts.bold, fontSize: 12, lineHeight: 15 }}>
                    {d.letter}
                  </AppText>
                </View>
              ))}
            </View>
          </Card>
        </>
      ) : null}

      {section === 'bests' ? (
        <Card padded={false} style={{ paddingVertical: spacing.xs }}>
          {GAMES.map((g, i) => {
            const s = p.stats[g.id];
            const hue = palette[g.hue];
            return (
              <View key={g.id} style={[styles.bestRow, i > 0 && styles.divider]}>
                <GameArt id={g.id} size={40} />
                <View style={{ flex: 1 }}>
                  <AppText variant="label" numberOfLines={1} style={{ fontFamily: fonts.heavy }}>
                    {g.name}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {s
                      ? `${s.plays} played · ${accuracy(s.totalCorrect, s.totalAttempts)}% right` +
                        (s.longestSequence
                          ? ` · ${s.longestSequence} ${g.id === 'reaction-rush' ? 'stars' : 'digits'}`
                          : '') +
                        (s.bestReactionMs ? ` · ${s.bestReactionMs} ms` : '')
                      : 'Not played yet'}
                  </AppText>
                </View>
                <View
                  style={styles.bests}
                  accessible
                  accessibilityLabel={`Best scores: ${BEST_MODES.map(([m, label]) => `${label} ${s?.bestScore[m] || 'none yet'}`).join(', ')}`}>
                  {BEST_MODES.map(([m, label]) => {
                    const v = s?.bestScore[m] ?? 0;
                    return (
                      <View key={m} style={[styles.bestCell, v > 0 && { backgroundColor: hue.soft }]}>
                        <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10, lineHeight: 13 }}>
                          {label}
                        </AppText>
                        <AppText
                          variant="label"
                          color={v > 0 ? hue.deep : colors.textMuted}
                          style={{ fontFamily: fonts.black, fontSize: 13, lineHeight: 17 }}>
                          {v > 0 ? v : '—'}
                        </AppText>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      {section === 'badges' ? (
        <>
          <Card
            hue={selectedBadge?.hue ?? 'sunshine'}
            tone="tint"
            style={styles.badgeDetail}
            accessibilityLiveRegion="polite">
            {selectedBadge ? (
              <>
                <AppText variant="label" style={{ fontFamily: fonts.black }}>
                  {selectedBadge.title}
                  {p.unlocked[selectedBadge.id] ? ' · Unlocked!' : ''}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {selectedBadge.description}
                </AppText>
              </>
            ) : (
              <>
                <AppText variant="label" style={{ fontFamily: fonts.black }}>
                  {`${unlockedCount} of ${ACHIEVEMENTS.length} collected`}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  Tap a badge to see how to earn it.
                </AppText>
              </>
            )}
          </Card>
          <Card style={{ padding: spacing.sm }}>
            <View style={styles.badgeGrid}>
              {ACHIEVEMENTS.map((a) => (
                <View key={a.id} style={styles.badgeCell}>
                  <AchievementBadge
                    def={a}
                    unlocked={!!p.unlocked[a.id]}
                    compact
                    size={48}
                    selected={a.id === badgeId}
                    onSelect={() => setBadgeId(a.id)}
                  />
                </View>
              ))}
            </View>
          </Card>
        </>
      ) : null}

      {section === 'history' ? (
        <Card style={{ gap: spacing.sm, padding: spacing.md }}>
          {p.history.length === 0 ? (
            <AppText variant="label" color={colors.textMuted}>
              Your games will show up here.
            </AppText>
          ) : (
            p.history.slice(0, 10).map((h, i) => <RoundRow key={`${h.finishedAt}-${i}`} round={h} />)
          )}
        </Card>
      ) : null}
      {section === 'history' && p.history.length > 0 ? (
        <Card padded={false}>
          <LinkRow
            icon={ChartColumn}
            hue="mint"
            title="Full history"
            body="Every round, and how you’re doing week by week"
            plus={!access.plus}
            onPress={() => router.push('/history')}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  headerButton: { width: 44, height: 42, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: palette.lavender.base,
  },
  // On the edge of the card, like the tags on the games, so that the level's name has the whole line
  rewardsChip: {
    position: 'absolute',
    top: -13,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: palette.lavender.deep,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  badgeDetail: { gap: 2, padding: spacing.md, minHeight: 72, justifyContent: 'center' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 110 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  barTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 34,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: { width: '100%', borderRadius: radius.sm },
  bestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  bests: { flexDirection: 'row', gap: 4 },
  bestCell: {
    width: 64,
    alignItems: 'center',
    paddingVertical: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
  },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  badgeCell: { width: '25%', alignItems: 'center', paddingHorizontal: 2 },
});
