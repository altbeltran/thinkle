import { router } from 'expo-router';
import { Dices, Lock, Sparkles, Swords } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { OnlineButtons } from '@/components/friend/OnlineButtons';
import { GameArt } from '@/components/game/GameArt';
import { GameChip } from '@/components/game/GameChip';
import { MATCH_MONSTER, Student } from '@/components/Student';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chunky } from '@/components/ui/Chunky';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { SlideIn } from '@/components/ui/SlideIn';
import { RIVALS, isRivalUnlocked, rivalSkill, type Rival } from '@/duel/rules';
import { GAMES, randomGameId } from '@/games/registry';
import type { GameId } from '@/games/types';
import { canMeetRival, toughestRival } from '@/plus/access';
import { useDuel } from '@/store/duel';
import { useAccess } from '@/store/entitlements';
import { getMonster } from '@/monsters/catalog';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

type Pick = GameId | 'random';
type State = 'open' | 'locked' | 'plus';

const LEVEL_LABEL = { easy: 'Easy puzzles', medium: 'Medium puzzles', hard: 'Hard puzzles' } as const;

/** Choose your rival: one big face-off, everyone else along the bottom. */
export default function DuelLobby() {
  const [pick, setPick] = useState<Pick>('random');
  const wins = useDuel((s) => s.wins);
  const losses = useDuel((s) => s.losses);
  const access = useAccess();
  const [rivalId, setRivalId] = useState(() => toughestRival(access, wins).id);

  const stateOf = (r: Rival): State =>
    !canMeetRival(access, r.id) ? 'plus' : isRivalUnlocked(r.id, wins) ? 'open' : 'locked';
  const index = RIVALS.findIndex((r) => r.id === rivalId);
  const rival = RIVALS[index];
  const state = stateOf(rival);
  const w = wins[rival.id] ?? 0;
  const l = losses[rival.id] ?? 0;

  // Smaller fighters on short phones, so the row of rivals still shows above the button.
  const { width, height } = useWindowDimensions();
  const art = height < 700 ? 76 : 104;

  const start = () => {
    const game = pick === 'random' ? randomGameId() : pick;
    router.push({ pathname: '/duel/[rival]', params: { rival: rival.id, game, autostart: '1' } });
  };

  return (
    <Screen
      contentStyle={{ gap: height < 700 ? spacing.sm : spacing.md }}
      footer={
        state === 'open' ? (
          <Button
            label={`Duel ${rival.name}!`}
            icon={Swords}
            hue="coral"
            onPress={start}
            accessibilityHint="Starts after a short countdown"
          />
        ) : state === 'plus' ? (
          <Button label="See what’s in Plus" icon={Sparkles} onPress={() => router.push('/plus')} />
        ) : (
          <Button label={`Beat ${RIVALS[index - 1].name} to unlock`} icon={Lock} disabled onPress={() => {}} />
        )
      }>
      <PageHeader title="Pick a rival" />

      <View style={styles.arena}>
        <View style={styles.floor} />
        <View style={styles.faceoff}>
          <View style={styles.actor}>
            <Student mood="excited" size={Math.round(art * MATCH_MONSTER)} onPress={() => {}} />
          </View>
          <View style={styles.vs}>
            <AppText variant="heading" color={palette.coral.deep} style={{ fontFamily: fonts.black }}>
              VS
            </AppText>
          </View>
          <SlideIn key={rival.id} from="right" distance={70} style={styles.actor}>
            <View style={state === 'locked' && { opacity: 0.5 }}>
              <Monster monster={getMonster(rival.monsterId)} mood="freed" size={art} friendly />
            </View>
          </SlideIn>
        </View>
        <View style={styles.speech} accessible accessibilityLabel={`${rival.name} says: ${rival.hello}`}>
          <AppText variant="label" center>{`“${rival.hello}”`}</AppText>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.nameRow}>
          <AppText variant="heading" style={{ fontFamily: fonts.black }}>
            {rival.name}
          </AppText>
          <View style={styles.tag}>
            <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
              {rival.title}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textMuted} style={styles.record}>
            {w + l > 0 ? `You ${w} – ${l} ${rival.name}` : 'Not played yet'}
          </AppText>
        </View>
        <Skill name="Speed" value={rivalSkill(rival).speed} />
        <Skill name="Brains" value={rivalSkill(rival).brains} />
        <AppText variant="caption" color={colors.textMuted}>
          {`${LEVEL_LABEL[rival.difficulty]}. Answer right to empty their bar!`}
        </AppText>
      </View>

      <View style={styles.roster} accessibilityRole="radiogroup" accessibilityLabel="Rivals">
        {RIVALS.map((r) => {
          const selected = r.id === rivalId;
          const s = stateOf(r);
          return (
            <Chunky
              key={r.id}
              color={selected ? palette.sunshine.base : colors.surface}
              edge={selected ? undefined : colors.border}
              outline={selected ? palette.sunshine.base : colors.border}
              accessibilityRole="radio"
              accessibilityLabel={`${r.name}, ${r.title}${s === 'plus' ? ', part of Plus' : s === 'locked' ? ', locked' : ''}`}
              accessibilityState={{ selected, checked: selected }}
              onPress={() => setRivalId(r.id)}
              style={{ flex: 1 }}
              faceStyle={styles.portrait}>
              <View
                style={s === 'locked' && { opacity: 0.4 }}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants">
                <Monster monster={getMonster(r.monsterId)} mood="freed" size={52} animated={false} friendly />
              </View>
              <AppText
                variant="caption"
                center
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[{ fontFamily: fonts.black }, width < 350 && { fontSize: 10.8 }]}>
                {r.title}
              </AppText>
              {s === 'open' ? null : (
                <View style={styles.mark}>
                  {s === 'plus' ? (
                    <Sparkles size={14} color={palette.lavender.deep} strokeWidth={2.6} />
                  ) : (
                    <Lock size={14} color={colors.textMuted} strokeWidth={2.6} />
                  )}
                </View>
              )}
            </Chunky>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.games}
        accessibilityRole="radiogroup"
        accessibilityLabel="Game">
        <GameChip selected={pick === 'random'} label="Random" onPress={() => setPick('random')}>
          <View style={styles.dice}>
            <Dices size={22} color={palette.lavender.deep} />
          </View>
        </GameChip>
        {GAMES.map((g) => (
          <GameChip key={g.id} selected={pick === g.id} label={g.name} onPress={() => setPick(g.id)}>
            <GameArt id={g.id} size={36} />
          </GameChip>
        ))}
      </ScrollView>

      <OnlineButtons />
    </Screen>
  );
}

/** How good a rival is at something, out of five. */
function Skill({ name, value }: { name: string; value: number }) {
  return (
    <View style={styles.skill} accessible accessibilityLabel={`${name}: ${value} of 5`}>
      <AppText variant="label" style={{ width: 60, fontFamily: fonts.heavy }}>
        {name}
      </AppText>
      {[1, 2, 3, 4, 5].map((n) => (
        <View key={n} style={[styles.pip, n <= value && styles.pipOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  arena: {
    backgroundColor: palette.coral.soft,
    borderRadius: radius.xl,
    borderWidth: 3,
    borderColor: palette.coral.base,
    padding: spacing.sm,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '46%',
    backgroundColor: palette.coral.base + '55',
  },
  faceoff: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  actor: { flex: 1, alignItems: 'center' },
  vs: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: palette.coral.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Always room for two lines, so the page doesn't jump between rivals.
  speech: {
    minHeight: 54,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  sheet: { gap: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: palette.coral.deep,
  },
  record: { flex: 1, textAlign: 'right', fontFamily: fonts.bold },
  skill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  pip: { flex: 1, height: 12, borderRadius: 6, backgroundColor: colors.border },
  pipOn: { backgroundColor: palette.coral.deep },
  roster: { flexDirection: 'row', gap: spacing.xs },
  portrait: { alignItems: 'center', paddingVertical: spacing.xs, paddingHorizontal: 2 },
  mark: {
    position: 'absolute',
    top: -6,
    right: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  games: { gap: spacing.xs, paddingRight: spacing.lg },
  dice: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: palette.lavender.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
