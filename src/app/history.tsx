import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { RoundRow } from '@/components/RoundRow';
import { PlusGate } from '@/components/plus/PlusGate';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { GAMES } from '@/games/registry';
import type { GameId } from '@/games/types';
import { haptic } from '@/lib/feedback';
import { ARCHIVE_LIMIT, weeklyTrend, type WeekPoint } from '@/progression/archive';
import { dateKey } from '@/progression/daily';
import { useHasPlus } from '@/store/entitlements';
import { useHistory } from '@/store/history';
import { useProgress } from '@/store/progress';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

const WEEKS = 8;
const PAGE = 25;

export default function HistoryPage() {
  const plus = useHasPlus();
  if (!plus) {
    return (
      <PlusGate
        what="Full history"
        detail="Your latest rounds and personal bests are always free on your Profile. Older rounds are kept safely on this device."
        backTo="/progress"
      />
    );
  }
  return <FullHistory />;
}

function weekLabel(p: WeekPoint): string {
  const [y, m, d] = p.startKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function FullHistory() {
  const archive = useHistory((s) => s.rounds);
  const recent = useProgress((s) => s.history);
  const all = archive.length > 0 ? archive : recent;
  const [game, setGame] = useState<GameId | 'all'>('all');
  const [shown, setShown] = useState(PAGE);
  const today = dateKey(new Date());
  const rounds = useMemo(() => (game === 'all' ? all : all.filter((r) => r.gameId === game)), [all, game]);
  const trend = useMemo(() => weeklyTrend(rounds, today, WEEKS), [rounds, today]);

  return (
    <Screen contentStyle={{ gap: spacing.md }}>
      <PageHeader title="Full history" backTo="/progress" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.xs }}
        accessibilityRole="radiogroup"
        accessibilityLabel="Show one game">
        {(['all', ...GAMES.map((g) => g.id)] as const).map((id) => {
          const selected = id === game;
          const name = id === 'all' ? 'All games' : GAMES.find((g) => g.id === id)!.name;
          return (
            <Bouncy
              key={id}
              scaleTo={0.94}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              onPress={() => {
                haptic('tap');
                setGame(id);
                setShown(PAGE);
              }}
              style={[styles.chip, selected && styles.chipOn]}>
              {id === 'all' ? null : <GameArt id={id} size={24} />}
              <AppText
                variant="label"
                color={selected ? palette.mint.deep : colors.textMuted}
                style={{ fontFamily: selected ? fonts.black : fonts.bold }}>
                {name}
              </AppText>
            </Bouncy>
          );
        })}
      </ScrollView>

      {rounds.length === 0 ? (
        <Card>
          <AppText color={colors.textMuted}>No rounds yet. They’ll show up here as you play.</AppText>
        </Card>
      ) : (
        <>
          <WeekChart title="Rounds each week" points={trend} value={(p) => p.rounds} format={String} />
          <WeekChart title="Right answers" points={trend} value={(p) => p.accuracy} format={(n) => `${n}%`} max={100} />
          <Card style={{ gap: spacing.sm, padding: spacing.md }}>
            <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
              {rounds.length === 1 ? '1 round' : `${rounds.length.toLocaleString()} rounds`}
            </AppText>
            {rounds.slice(0, shown).map((r, i) => (
              <RoundRow key={`${r.finishedAt}-${i}`} round={r} />
            ))}
            {rounds.length > shown ? (
              <Button label="Show more" variant="secondary" size="md" onPress={() => setShown((n) => n + PAGE)} />
            ) : null}
          </Card>
          {all.length >= ARCHIVE_LIMIT ? (
            <AppText variant="caption" center color={colors.textMuted}>
              {`Showing your latest ${ARCHIVE_LIMIT.toLocaleString()} rounds.`}
            </AppText>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** One bar per week. Tap a bar to read it; it opens on the newest week with rounds. */
function WeekChart({
  title,
  points,
  value,
  format,
  max,
}: {
  title: string;
  points: WeekPoint[];
  value: (p: WeekPoint) => number | null;
  format: (n: number) => string;
  max?: number;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const values = points.map(value);
  const latest = values.reduce<number>((at, v, i) => (v ? i : at), points.length - 1);
  const at = picked ?? latest;
  const top = max ?? Math.max(1, ...values.map((v) => v ?? 0));
  const read = (i: number) => (values[i] === null ? 'no rounds' : format(values[i]));

  return (
    <Card style={{ gap: spacing.sm, padding: spacing.md }}>
      <View style={styles.chartHead}>
        <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
          {title}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} accessibilityLiveRegion="polite">
          {`Week of ${weekLabel(points[at])}: `}
          <AppText variant="caption" style={{ fontFamily: fonts.black }}>
            {read(at)}
          </AppText>
        </AppText>
      </View>
      <View style={styles.bars}>
        {points.map((p, i) => (
          <Bouncy
            key={p.startKey}
            scaleTo={0.96}
            accessibilityRole="button"
            accessibilityLabel={`Week of ${weekLabel(p)}: ${read(i)}`}
            accessibilityState={{ selected: i === at }}
            onPress={() => setPicked(i)}
            style={styles.col}>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  {
                    height: `${values[i] ? Math.max(5, (values[i] / top) * 100) : 0}%`,
                    backgroundColor: i === at ? palette.mint.deep : palette.mint.base,
                  },
                ]}
              />
            </View>
          </Bouncy>
        ))}
      </View>
      <View style={styles.chartHead}>
        <AppText variant="caption" color={colors.textMuted}>
          {weekLabel(points[0])}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          This week
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { borderColor: palette.mint.deep, backgroundColor: palette.mint.soft },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' },
  bars: { flexDirection: 'row', height: 92, gap: 6, borderBottomWidth: 1.5, borderBottomColor: colors.border },
  col: { flex: 1, alignItems: 'center' },
  track: { flex: 1, width: '100%', maxWidth: 24, justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
