import { router } from 'expo-router';
import { ArrowLeft, Dices, Lock, Swords } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/game/GameArt';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { RIVALS, isRivalUnlocked, type Rival } from '@/duel/rules';
import { GAMES } from '@/games/registry';
import type { GameId } from '@/games/types';
import { haptic } from '@/lib/feedback';
import { goHome } from '@/lib/navigation';
import { useDuel } from '@/store/duel';
import { getMonster } from '@/story/chapters';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

type Pick = GameId | 'random';

function randomGameId(): GameId {
  return GAMES[Math.floor(Math.random() * GAMES.length)].id;
}

const LEVEL_LABEL = { easy: 'Easy puzzles', medium: 'Medium puzzles', hard: 'Hard puzzles' } as const;

export default function DuelLobby() {
  const [pick, setPick] = useState<Pick>('random');
  const wins = useDuel((s) => s.wins);
  const losses = useDuel((s) => s.losses);

  const start = (rival: Rival) => {
    haptic('tap');
    const game = pick === 'random' ? randomGameId() : pick;
    router.push({ pathname: '/duel/[rival]', params: { rival: rival.id, game } });
  };

  return (
    <Screen>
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
            Brain duel
          </AppText>
          <AppText variant="title">Duel a rival</AppText>
        </View>
      </View>

      <Card hue="coral" tone="tint" style={{ gap: 6 }}>
        <AppText variant="label" style={{ fontFamily: fonts.heavy }}>
          How to win
        </AppText>
        <Rule n="1" text="You and your rival answer at the same time." />
        <Rule n="2" text="Your right answers drain their power bar. Theirs fill it back up!" />
        <Rule n="3" text="Empty their bar to win, or have more power when time runs out." />
      </Card>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="heading">Pick a game</AppText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.games}
          accessibilityRole="radiogroup">
          <GameChip selected={pick === 'random'} label="Random" onPress={() => setPick('random')}>
            <View style={[styles.dice, { backgroundColor: palette.lavender.soft }]}>
              <Dices size={22} color={palette.lavender.deep} />
            </View>
          </GameChip>
          {GAMES.map((g) => (
            <GameChip key={g.id} selected={pick === g.id} label={g.name} onPress={() => setPick(g.id)}>
              <GameArt id={g.id} size={36} />
            </GameChip>
          ))}
        </ScrollView>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="heading">Rivals</AppText>
        {RIVALS.map((rival, i) => {
          const open = isRivalUnlocked(rival.id, wins);
          const w = wins[rival.id] ?? 0;
          const l = losses[rival.id] ?? 0;
          return (
            <Card key={rival.id} style={[styles.rival, !open && { opacity: 0.7 }]}>
              <Monster monster={getMonster(rival.monsterId)} mood="freed" size={72} animated={false} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.nameRow}>
                  <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
                    {rival.name}
                  </AppText>
                  <View style={[styles.tag, { backgroundColor: palette.coral.soft }]}>
                    <AppText variant="caption" color={palette.coral.deep} style={{ fontFamily: fonts.black }}>
                      {rival.title}
                    </AppText>
                  </View>
                </View>
                <AppText variant="caption" color={colors.textMuted}>
                  {`${LEVEL_LABEL[rival.difficulty]} · ${Math.round(rival.accuracy * 100)}% right`}
                </AppText>
                {open ? (
                  <AppText variant="caption" style={{ fontFamily: fonts.bold }}>
                    {w + l > 0
                      ? `You: ${w} ${w === 1 ? 'win' : 'wins'} · ${l} ${l === 1 ? 'loss' : 'losses'}`
                      : 'Not played yet'}
                  </AppText>
                ) : (
                  <View style={styles.nameRow}>
                    <Lock size={14} color={colors.textMuted} />
                    <AppText variant="caption" color={colors.textMuted}>
                      {`Beat ${RIVALS[i - 1].name} to unlock`}
                    </AppText>
                  </View>
                )}
              </View>
              {open ? (
                <Button
                  label="Duel"
                  icon={Swords}
                  hue="coral"
                  size="md"
                  onPress={() => start(rival)}
                  accessibilityHint={`Starts a duel against ${rival.name}`}
                />
              ) : null}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

function Rule({ n, text }: { n: string; text: string }) {
  return (
    <View style={styles.rule}>
      <View style={styles.ruleNum}>
        <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
          {n}
        </AppText>
      </View>
      <AppText variant="label" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

function GameChip({
  selected,
  label,
  onPress,
  children,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Bouncy
      scaleTo={0.92}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.gameChip, selected && { borderColor: palette.coral.deep, backgroundColor: palette.coral.soft }]}>
      {children}
      <AppText
        variant="caption"
        center
        numberOfLines={1}
        color={selected ? palette.coral.deep : colors.text}
        style={{ fontFamily: selected ? fonts.black : fonts.bold }}>
        {label}
      </AppText>
    </Bouncy>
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
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  ruleNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: palette.coral.deep,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  games: { gap: spacing.xs, paddingRight: spacing.lg },
  gameChip: {
    width: 84,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dice: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rival: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  tag: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: radius.pill },
});
