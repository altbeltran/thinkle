import { Redirect, router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Play, Shuffle, Users, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTodaysWorkout } from '@/components/daily/WorkoutPanel';
import { GuideHint } from '@/components/guide/GuideHint';
import { FreeFriends, MeetVillage } from '@/components/guide/GuideTalk';
import { TapHand } from '@/components/guide/TapHand';
import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { PopIn } from '@/components/ui/PopIn';
import { DECORATION_ART } from '@/components/world/art';
import { Creature } from '@/components/world/Creature';
import { lightAt } from '@/components/world/light';
import { QuestButton } from '@/components/world/QuestButton';
import { ResourceIcon } from '@/components/world/ResourceIcon';
import { StudentOnMap } from '@/components/world/StudentOnMap';
import { useCamera } from '@/components/world/useCamera';
import { HUD_HEIGHT, WorldHud } from '@/components/world/WorldHud';
import { NEXT_FOG_MS, WorldMap } from '@/components/world/WorldMap';
import { WorldSheet, type SheetTopic } from '@/components/world/WorldSheet';
import { getGame, randomGameId } from '@/games/registry';
import { MEET, guideNow, playText } from '@/guide/guide';
import { useMonsters } from '@/hooks/useMonsters';
import { useReduceMotion } from '@/hooks/useMotion';
import { haptic, playSound } from '@/lib/feedback';
import { openGame } from '@/lib/navigation';
import { friendOf } from '@/monsters/friends';
import { COMPANION_SPOT, whoIsOut } from '@/monsters/village';
import { MATCH_URL } from '@/online/config';
import { dateKey } from '@/progression/daily';
import { levelFromXp } from '@/progression/levels';
import { useGuide } from '@/store/guide';
import { useProgress } from '@/store/progress';
import { useWardrobe } from '@/store/wardrobe';
import { useWorld } from '@/store/world';
import { colors, fonts, maxContentWidth, palette, radius, shadows, spacing } from '@/theme/tokens';
import { getBuilding, isOpen, openedBy, withThe, type BuildingId } from '@/world/buildings';
import { nextCastle } from '@/world/castle';
import { goalOf, type Goal } from '@/world/goal';
import { PARK, START_VIEW, spotOf, type IsletBuilding, type SpotId } from '@/world/map';
import { QUESTS_FROM_CASTLE, type QuestDef } from '@/world/quests';
import { RESOURCES } from '@/world/resources';
import { gamesFor, resourceFor } from '@/world/rewards';
import { UPGRADE_IDS, boostsOf, nextUpgrade, type UpgradeId } from '@/world/upgrades';
import { getDecoration, type DecorationId } from '@/world/workshop';

/** Height of the tab bar without the phone's own space under it. */
const TAB_BAR = 75;
const PLAY = 66;
const QUESTS = 62;
/** How long the news stays up after the castle grows. */
const NEWS_MS = 5500;
const GOAL: Record<Goal['for'], string> = {
  castle: 'For your castle',
  academy: 'For your Academy',
  mine: 'For your Mine',
};

function greeting(hour: number): string {
  if (hour < 5) return 'Hello, night owl!';
  if (hour < 12) return 'Good morning!';
  if (hour < 18) return 'Good afternoon!';
  return 'Good evening!';
}

/** Thinkle Village: the first thing you see, and the way into everything else. */
export default function World() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const focused = useIsFocused();
  const chosen = useWardrobe((s) => s.chosen);
  const castle = useWorld((s) => s.castle);
  const wallet = useWorld((s) => s.wallet);
  const levels = useWorld((s) => s.levels);
  const placed = useWorld((s) => s.placed);
  const playerLevel = useProgress((s) => levelFromXp(s.xp).level);
  const { free, friends, companion } = useMonsters();
  const workout = useTodaysWorkout();

  const [topic, setTopic] = useState<SheetTopic>({ kind: 'castle' });
  const [sheet, setSheet] = useState(false);
  /** What grew last while this screen was open, to play its celebration. */
  const [built, setBuilt] = useState<{ id: BuildingId; n: number }>({ id: 'castle', n: 0 });
  const [clearing, setClearing] = useState<readonly BuildingId[]>([]);
  const [news, setNews] = useState<string | null>(null);
  const [placing, setPlacing] = useState<DecorationId | null>(null);
  const [landed, setLanded] = useState<DecorationId | null>(null);
  const tour = useRef<ReturnType<typeof setTimeout>[]>([]);

  const bottom = TAB_BAR + Math.max(insets.bottom, 12) + spacing.sm;
  // On short phones the village moves up a little, so the quest button never covers the Arena's sign.
  const quests = castle >= QUESTS_FROM_CASTLE && height < 700 ? QUESTS : 0;
  const camera = useCamera(
    { width, top: insets.top + HUD_HEIGHT, bottom: height - bottom - PLAY - quests - spacing.xs },
    reduceMotion,
  );
  const hour = new Date().getHours();
  const light = lightAt(hour);
  const moving = focused && !reduceMotion;

  useEffect(() => {
    if (!news) return;
    const id = setTimeout(() => {
      setNews(null);
      setClearing([]);
    }, NEWS_MS);
    return () => clearTimeout(id);
  }, [news]);

  useEffect(() => () => tour.current.forEach(clearTimeout), []);
  useEffect(() => {
    // New quests arrive when you come home on a new day.
    if (focused) useWorld.getState().visit(new Date());
  }, [focused, castle]);

  // After today's workout, the big button offers a game that earns what is being saved up for.
  const goal = goalOf({ castle, wallet, levels });
  const helpful = goal ? gamesFor(goal.need)[0] : undefined;
  // New players are shown around first. Until then the big button is about the castle, not the workout.
  const guide = guideNow(
    useGuide((s) => s.step),
    { castle, canRaise: !!nextCastle(castle, wallet)?.ready },
  );
  const guiding = guide !== 'done';
  const played = useProgress((s) => s.totalGames > 0);
  const upNext = guiding ? (helpful ?? gamesFor('gold')[0]) : (workout.next ?? helpful);
  const missing = goal && {
    amount: nextCastle(castle, wallet)?.missing[goal.need] ?? 0,
    name: RESOURCES.find((r) => r.id === goal.need)!.name,
  };
  const game = upNext ? getGame(upNext)! : null;
  /** Narrow phones get shorter words on the big button, so a game's name is never cut off. */
  const narrow = width < 380;

  /** Visits places on the map one after another. Touching anything ends it. */
  const stopTour = () => {
    tour.current.forEach(clearTimeout);
    tour.current = [];
  };
  const visit = (ids: readonly BuildingId[]) => {
    stopTour();
    camera.dragged.set(false);
    // With reduced motion the map jumps instead of gliding, so it jumps only once.
    const stops = reduceMotion ? ids.slice(0, 1) : ids;
    // First the building grows, then the camera follows the fog lifting.
    tour.current = stops.map((id, i) =>
      setTimeout(
        () => {
          if (!camera.dragged.get()) camera.goTo(spotOf(id));
        },
        reduceMotion ? 0 : 450 + i * NEXT_FOG_MS,
      ),
    );
  };
  const show = (t: SheetTopic) => {
    stopTour();
    setTopic(t);
    setSheet(true);
  };
  const open = (id: BuildingId) => {
    if (!isOpen(id, castle)) return show({ kind: 'fog', id });
    if (id === 'castle' || id === 'workshop' || id === 'market' || id === 'lab') return show({ kind: id });
    if (id === 'academy' || id === 'mine') return show({ kind: 'upgrade', id });
    if (id === 'arena') return router.navigate('/arena');
    if (id === 'sanctuary') return router.navigate('/monsters');
    if (id === 'hall') return router.navigate({ pathname: '/progress', params: { section: 'badges' } });
    return router.push('/wardrobe');
  };
  const celebrate = (id: BuildingId, text: string) => {
    setBuilt((last) => ({ id, n: last.n + 1 }));
    playSound('fanfare');
    haptic('celebrate');
    setNews(text);
  };
  const build = () => {
    if (!nextCastle(castle, wallet)?.ready) return;
    // The panel closes first, so it never shows the level after this one.
    setSheet(false);
    if (!useWorld.getState().raise()) return;
    const level = castle + 1;
    const opened = openedBy(level);
    const names = opened.map((b) => withThe(b.name)).join(' and ');
    celebrate(
      'castle',
      opened.length
        ? `Castle level ${level}! ${names[0].toUpperCase()}${names.slice(1)} ${opened.length > 1 ? 'are' : 'is'} open.`
        : `Castle level ${level}! What a view.`,
    );
    setClearing(reduceMotion ? [] : opened.map((b) => b.id));
    visit(opened.length ? opened.map((b) => b.id) : ['castle']);
  };
  const upgrade = (id: UpgradeId) => {
    if (!nextUpgrade(id, levels, castle, wallet)?.ready) return;
    setSheet(false);
    if (!useWorld.getState().upgrade(id)) return;
    celebrate(id, `${getBuilding(id).name} level ${levels[id] + 1}!`);
    visit([id]);
  };
  /** Closes the panel and lets the player choose a spot on the map. */
  const startPlacing = (id: DecorationId) => {
    setSheet(false);
    stopTour();
    setNews(null);
    setLanded(null);
    setPlacing(id);
    camera.goTo(PARK);
  };
  const placeAt = (spot: SpotId) => {
    if (!placing || !useWorld.getState().place(placing, spot)) return;
    setLanded(placing);
    setPlacing(null);
    playSound('complete');
    haptic('success');
  };
  const follow = (go: QuestDef['go']) => {
    setSheet(false);
    if (go === 'story') return router.navigate('/story');
    if (go === 'battle') return router.navigate('/arena');
    openGame(go === 'any' ? (upNext ?? randomGameId()) : go);
  };

  const out = whoIsOut(free, companion, (id) => isOpen(id, castle), dateKey(new Date()));
  const creatures = Object.fromEntries(
    (Object.keys(out) as IsletBuilding[]).map((at) => [at, { id: out[at]!, look: friendOf(friends, out[at]!).wears }]),
  );
  const details: Partial<Record<BuildingId, string>> = {
    sanctuary: free.length > 0 ? `${free.length} ${free.length > 1 ? 'friends' : 'friend'}` : undefined,
    mine: `+${boostsOf(levels, castle).crystals}`,
  };
  const ready: Partial<Record<BuildingId, boolean>> = { castle: !!nextCastle(castle, wallet)?.ready };
  for (const id of UPGRADE_IDS) ready[id] = isOpen(id, castle) && !!nextUpgrade(id, levels, castle, wallet)?.ready;

  /** What Mo talks about, a little higher than the middle, because the words cover the lower part. */
  const lookFor = (look: (typeof MEET)[number]['look']) => {
    const up = 56 / camera.scale;
    camera.goTo(look === 'fog' ? { x: 580, y: 226 + up } : { x: START_VIEW.x, y: 378 + up });
  };
  /** The pointing hand, on the castle's door. */
  const castleHand = { left: spotOf('castle').x * camera.scale + 6, top: (spotOf('castle').y - 34) * camera.scale };

  if (!chosen) return <Redirect href="/student" />;

  return (
    <GestureHandlerRootView style={styles.root}>
      {focused ? <StatusBar style={light.stars ? 'light' : 'dark'} /> : null}
      <WorldMap
        camera={camera}
        castle={castle}
        levels={levels}
        placed={placed}
        light={light}
        moving={moving}
        ready={ready}
        details={details}
        clearing={clearing}
        built={built}
        placing={placing}
        landed={landed}
        onOpen={open}
        onDecoration={(id) => show({ kind: 'workshop', id })}
        onPlace={placeAt}
        onPark={() => open('workshop')}
        creatures={creatures}>
        <StudentOnMap
          scale={camera.scale}
          moving={moving}
          hello={
            guiding
              ? null
              : game
                ? `${greeting(hour)} Ready for ${game.name}?`
                : `${greeting(hour)} Play anything you like!`
          }
        />
        {guide === 'build' && !sheet ? <TapHand style={castleHand} /> : null}
        {companion ? (
          <Creature
            id={companion}
            look={friendOf(friends, companion).wears}
            at={COMPANION_SPOT}
            scale={camera.scale}
            moving={moving}
            big
          />
        ) : null}
      </WorldMap>

      <View style={[styles.top, { paddingTop: insets.top }]} pointerEvents="box-none">
        <View style={styles.inner} pointerEvents="box-none">
          <WorldHud awake={focused} onResource={(id) => show({ kind: 'resource', id })} />
          {news ? (
            <PopIn style={[styles.news, shadows.soft]}>
              <AppText variant="subheading" center accessibilityLiveRegion="polite" style={{ fontFamily: fonts.black }}>
                {news}
              </AppText>
            </PopIn>
          ) : null}
        </View>
      </View>

      <View style={[styles.bottom, { bottom }]} pointerEvents="box-none">
        {placing ? (
          <View style={styles.inner}>
            <View style={[styles.placing, shadows.soft]}>
              <Image source={DECORATION_ART[placing].source} contentFit="contain" style={styles.thumb} alt="" />
              <AppText
                variant="label"
                numberOfLines={2}
                accessibilityLiveRegion="polite"
                style={{ flex: 1, fontFamily: fonts.black }}>
                {`Tap a place for your ${getDecoration(placing).name}`}
              </AppText>
              <Chunky
                color={colors.surfaceMuted}
                edge={colors.border}
                depth={4}
                corner={16}
                accessibilityLabel="Not now"
                accessibilityHint="Keeps it in the Workshop"
                onPress={() => setPlacing(null)}
                faceStyle={styles.cancel}>
                <X size={22} color={colors.text} strokeWidth={2.8} />
              </Chunky>
            </View>
          </View>
        ) : (
          <View style={styles.inner} pointerEvents="box-none">
            {guide === 'meet' ? (
              <MeetVillage
                onLook={lookFor}
                onDone={() => useGuide.getState().goTo('play')}
                onSkip={() => useGuide.getState().goTo('done')}
              />
            ) : guide === 'friends' && !news && !sheet ? (
              <FreeFriends
                onStory={() => {
                  useGuide.getState().goTo('done');
                  router.navigate('/story');
                }}
                onLater={() => useGuide.getState().goTo('done')}
              />
            ) : null}
            {guide === 'play' || guide === 'build' ? (
              <View style={{ marginBottom: spacing.xs }}>
                <GuideHint
                  text={
                    guide === 'build' ? 'We have enough! Tap the castle and make it grow.' : playText(played, missing)
                  }
                  mood={played ? 'excited' : 'happy'}
                  closeLabel="Stop the guide"
                  onClose={() => useGuide.getState().goTo('done')}
                />
              </View>
            ) : null}
            {guiding ? null : <QuestButton onPress={() => show({ kind: 'quests' })} />}
            <View
              style={[styles.actions, (guide === 'meet' || guide === 'friends') && { display: 'none' }]}
              pointerEvents="box-none">
              <Chunky
                color={palette.sunshine.base}
                depth={6}
                accessibilityLabel={game ? `Play ${game.name}` : 'Surprise me'}
                accessibilityHint={
                  workout.next && !guiding
                    ? `Today’s workout, game ${workout.done.length + 1} of ${workout.games.length}`
                    : game
                      ? 'Earns what your village needs most'
                      : 'Opens a random game'
                }
                onPress={() => openGame(upNext ?? randomGameId())}
                style={{ flex: 1 }}
                faceStyle={styles.play}>
                <View style={{ flex: 1 }}>
                  <AppText variant="caption" numberOfLines={1} style={styles.kicker}>
                    {workout.next && !guiding
                      ? `${narrow ? 'Workout' : 'Today’s workout'} · ${workout.done.length + 1} of ${workout.games.length}`
                      : goal
                        ? GOAL[goal.for]
                        : guiding
                          ? 'Or play some more'
                          : 'Workout done!'}
                  </AppText>
                  <AppText
                    variant={narrow ? 'subheading' : 'heading'}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ fontFamily: fonts.black }}>
                    {game ? game.name : 'Surprise me'}
                  </AppText>
                </View>
                {game && width >= 350 ? <ResourceIcon id={resourceFor(game.id)} size={30} /> : null}
                <View style={styles.playIcon}>
                  {game ? (
                    <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
                  ) : (
                    <Shuffle size={20} color="#FFFFFF" strokeWidth={2.8} />
                  )}
                </View>
              </Chunky>
              {guide === 'play' ? <TapHand style={styles.playHand} /> : null}
              {MATCH_URL && !guiding ? (
                <Chunky
                  color={palette.grape.deep}
                  depth={6}
                  accessibilityLabel="Play a friend"
                  accessibilityHint="Play someone you know with a room code"
                  onPress={() => router.push('/friend')}
                  faceStyle={styles.friend}>
                  <Users size={22} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2.2} />
                  <AppText variant="caption" color="#FFFFFF" style={styles.kicker}>
                    Friend
                  </AppText>
                </Chunky>
              ) : null}
            </View>
          </View>
        )}
      </View>

      <WorldSheet
        open={sheet}
        topic={topic}
        playerLevel={playerLevel}
        onTopic={setTopic}
        onBuild={build}
        onUpgrade={upgrade}
        onStudy={(id) => {
          if (!useWorld.getState().study(id, playerLevel)) return;
          playSound('levelUp');
          haptic('celebrate');
        }}
        onSwap={(from, to, get) => {
          const ok = useWorld.getState().swap(from, to, get);
          if (ok) playSound('timeBonus');
          return ok;
        }}
        onMake={(id) => {
          if (useWorld.getState().make(id)) startPlacing(id);
        }}
        onPlace={startPlacing}
        onPutAway={(id) => useWorld.getState().putAway(id)}
        onCollect={(slot) => {
          const reward = useWorld.getState().collect(slot);
          if (reward) {
            playSound('complete');
            haptic('success');
          }
          return reward;
        }}
        onSwapQuest={(slot) => useWorld.getState().swapQuest(slot)}
        onGo={follow}
        onGames={() => {
          setSheet(false);
          router.navigate('/games');
        }}
        onPlay={(id) => {
          setSheet(false);
          openGame(id);
        }}
        onClose={() => setSheet(false)}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  // A browser would scroll a hidden overflow sideways to show a focused building. It can't scroll a clipped one.
  root: { flex: 1, overflow: Platform.OS === 'web' ? ('clip' as 'hidden') : 'hidden' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  inner: { width: '100%', maxWidth: maxContentWidth, paddingHorizontal: spacing.md },
  news: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: palette.sunshine.base,
  },
  actions: { flexDirection: 'row', gap: spacing.xs },
  playHand: { right: '26%', bottom: -16 },
  play: {
    minHeight: PLAY - 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  kicker: { fontFamily: fonts.heavy, lineHeight: 16 },
  playIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.lavender.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: PLAY,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  thumb: { width: 44, height: 54 },
  cancel: { width: 44, height: 42, alignItems: 'center', justifyContent: 'center' },
  friend: { width: 68, minHeight: PLAY - 6, alignItems: 'center', justifyContent: 'center', gap: 1 },
});
