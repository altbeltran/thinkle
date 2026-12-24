import { router } from 'expo-router';
import { Heart, Play } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { MonsterPanel, UnknownPanel } from '@/components/monsters/MonsterPanel';
import { MonsterTile } from '@/components/monsters/MonsterTile';
import { PlusTag } from '@/components/plus/PlusTag';
import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import type { GameId } from '@/games/types';
import { useMonsters } from '@/hooks/useMonsters';
import { openGame } from '@/lib/navigation';
import { MONSTER_IDS, getMonster, type MonsterId } from '@/monsters/catalog';
import { needsPlus, rarityOf, roundsOf } from '@/monsters/collection';
import { friendOf, gamesOf, nextGrowth } from '@/monsters/friends';
import { whereNext } from '@/plus/access';
import { useAccess } from '@/store/entitlements';
import { useProgress } from '@/store/progress';
import { useStory } from '@/store/story';
import { useWorld } from '@/store/world';
import { getChapter } from '@/story/chapters';
import { colors, fonts, maxContentWidth, palette, radius, spacing, tabBarSpace } from '@/theme/tokens';

const GAP = spacing.xs;

/** The creatures you have set free, the ones still lost in the fog, and the way into the story. */
export default function Monsters() {
  const { width } = useWindowDimensions();
  const access = useAccess();
  const stats = useProgress((s) => s.stats);
  const wallet = useWorld((s) => s.wallet);
  const { free, friends, companion } = useMonsters();
  const [open, setOpen] = useState<MonsterId | null>(null);
  /** Stays while the panel closes, so it doesn't empty first. */
  const [shown, setShown] = useState<MonsterId>('smudge');

  const met = (id: MonsterId) => free.includes(id);
  const here = MONSTER_IDS.filter((id) => met(id) || !needsPlus(id, access));
  const inPlus = MONSTER_IDS.filter((id) => !here.includes(id));
  const inner = Math.min(width - 2 * spacing.lg, maxContentWidth);
  const across = inner >= 460 ? 6 : 4;
  const size = Math.floor((inner - (across - 1) * GAP) / across);

  /** The game of its skill that was played longest ago, so the Play button offers all of them in turn. */
  const gameFor = (id: MonsterId): GameId =>
    gamesOf(id).reduce((a, b) => ((stats[b]?.lastPlayedAt ?? 0) < (stats[a]?.lastPlayedAt ?? 0) ? b : a));
  const leave = (go: () => void) => {
    setOpen(null);
    go();
  };

  const grid = (ids: readonly MonsterId[]) => (
    <View style={styles.grid}>
      {ids.map((id) => (
        <MonsterTile
          key={id}
          id={id}
          size={size}
          met={met(id)}
          friend={friendOf(friends, id)}
          walking={companion === id}
          ready={met(id) && !!nextGrowth(id, rarityOf(id), friends, wallet)?.ready}
          onPress={() => {
            setShown(id);
            setOpen(id);
          }}
        />
      ))}
    </View>
  );

  return (
    <Screen bottomInset={tabBarSpace} lively contentStyle={{ gap: spacing.md }}>
      <View style={styles.header}>
        <AppText variant="title" style={{ flex: 1 }}>
          Monsters
        </AppText>
        <View
          style={styles.count}
          accessible
          accessibilityLabel={`${here.filter(met).length} of ${here.length} creatures are your friends`}>
          <Heart size={17} color={palette.coral.deep} fill={palette.coral.base} strokeWidth={2.4} />
          <AppText variant="label" style={{ fontFamily: fonts.black }}>
            {`${here.filter(met).length}/${here.length}`}
          </AppText>
        </View>
      </View>

      <StoryButton />
      {grid(here)}
      {inPlus.length > 0 ? (
        <>
          <View style={styles.more}>
            <AppText variant="subheading" style={{ fontFamily: fonts.black }}>
              In more lands
            </AppText>
            <PlusTag />
          </View>
          {grid(inPlus)}
        </>
      ) : null}

      <Sheet visible={open !== null} onClose={() => setOpen(null)}>
        {met(shown) ? (
          <MonsterPanel
            key={shown}
            id={shown}
            game={gameFor(shown)}
            friends={friends}
            wallet={wallet}
            walking={companion === shown}
            onPlay={(g) => leave(() => openGame(g))}
          />
        ) : (
          <UnknownPanel
            id={shown}
            game={gameFor(shown)}
            rounds={roundsOf(getMonster(shown).skill, stats)}
            plus={needsPlus(shown, access)}
            onPlay={(g) => leave(() => openGame(g))}
            onStory={() => leave(() => router.push('/story'))}
            onPlus={() => leave(() => router.push('/plus'))}
          />
        )}
      </Sheet>
    </Screen>
  );
}

/** Where the story goes on, and who is waiting there. */
function StoryButton() {
  const stars = useStory((s) => s.stars);
  const access = useAccess();
  const { level, state } = whereNext(access, stars);
  const narrow = useWindowDimensions().width < 350;
  const chapter = getChapter(level.chapterId)!;
  const started = Object.keys(stars).length > 0;
  return (
    <Chunky
      color={palette.mint.base}
      depth={6}
      accessibilityLabel={`${started ? 'Go on with the story' : 'Start the story'}. ${chapter.land}, level ${level.number}`}
      onPress={() => router.push('/story')}
      faceStyle={styles.story}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Monster
          monster={getMonster(level.monsterId)}
          mood={state === 'done' ? 'freed' : 'muddled'}
          size={narrow ? 60 : 72}
          animated={false}
          ambience={false}
        />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="caption" numberOfLines={1} style={{ fontFamily: fonts.heavy }}>
          {state === 'done' ? 'The story' : started ? `Story · level ${level.number}` : 'Free them all!'}
        </AppText>
        <AppText variant={narrow ? 'subheading' : 'heading'} numberOfLines={1} style={{ fontFamily: fonts.black }}>
          {started ? chapter.land : 'Start the story'}
        </AppText>
      </View>
      <View style={styles.playIcon}>
        <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
      </View>
    </Chunky>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: palette.coral.base,
  },
  story: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: 6, paddingRight: spacing.sm },
  playIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.mint.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  more: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
});
