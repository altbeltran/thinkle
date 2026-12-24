import { router } from 'expo-router';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
  Play,
  Sparkles,
  Star,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { PlusTag } from '@/components/plus/PlusTag';
import { GoalPanel } from '@/components/story/GoalPanel';
import { LandMap } from '@/components/story/LandMap';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chunky } from '@/components/ui/Chunky';
import { Screen } from '@/components/ui/Screen';
import { SlideIn } from '@/components/ui/SlideIn';
import { tapFeedback } from '@/lib/feedback';
import { canEnterLand, countedLands, whereNext } from '@/plus/access';
import { useAccess } from '@/store/entitlements';
import { useStory } from '@/store/story';
import { getMonster } from '@/monsters/catalog';
import { MAP_PAGES, lastLevel, pageOf } from '@/story/goal';
import { chapterStars, isChapterUnlocked, landBefore, nextInLand, totalStars } from '@/story/rules';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

/** A sideways swipe this long turns to the next map. */
const SWIPE = 48;

/** Story mode: the goal on top, then one map at a time. Swipe, use the arrows, or tap a key to travel. */
export default function StoryMap() {
  const stars = useStory((s) => s.stars);
  const { width } = useWindowDimensions();
  const access = useAccess();
  const { level: current, state } = whereNext(access, stars);
  const total = totalStars(stars, countedLands(access));
  const started = Object.keys(stars).length > 0;

  // Opens where you are. If the next land is part of Plus, that's the end of the last land you can enter.
  const home = pageOf(current.id) - (state === 'plus' ? 1 : 0);
  const [visited, setVisited] = useState<{ index: number; from: 'left' | 'right'; home: number } | null>(null);
  // Winning your way onto a new map moves you along with it.
  const place = visited && visited.home === home ? visited : { index: home, from: 'right' as const };
  const page = MAP_PAGES[place.index];
  const chapter = page.land;
  const hue = palette[chapter.hue];

  const goTo = (index: number) => {
    if (index < 0 || index >= MAP_PAGES.length || index === place.index) return;
    setVisited({ index, from: index > place.index ? 'right' : 'left', home });
  };
  const travel = (step: 1 | -1) => {
    tapFeedback();
    goTo(place.index + step);
  };
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > SWIPE) travel(g.dx < 0 ? 1 : -1);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [place.index, home],
  );

  const plus = !canEnterLand(access, chapter.id);
  const intro = !started && place.index === 0;
  const open = !plus && isChapterUnlocked(chapter, stars);
  const cs = chapterStars(chapter, stars);
  const next = open ? nextInLand(chapter, stars) : null;
  const before = landBefore(chapter);
  const gate = before ? getMonster(lastLevel(before).monsterId).name : 'the last monster';
  const openLevel = (id: string) => router.push({ pathname: '/battle/[level]', params: { level: id } });

  return (
    <Screen scroll={false} lively contentStyle={{ gap: spacing.sm }}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/monsters'))}
          hitSlop={6}
          style={styles.back}>
          <ArrowLeft size={24} color={colors.text} strokeWidth={2.6} />
        </Pressable>
        <AppText variant="heading" numberOfLines={1} style={{ flex: 1, fontFamily: fonts.black }}>
          Story
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="How it all began"
          accessibilityHint="Shows the opening story again"
          onPress={() => {
            tapFeedback();
            router.push({ pathname: '/opening', params: { again: '1' } });
          }}
          hitSlop={6}
          style={styles.book}>
          <BookOpen size={20} color={palette.lavender.deep} strokeWidth={2.6} />
        </Pressable>
        <View style={styles.chip} accessible accessibilityLabel={`${total.earned} of ${total.max} stars collected`}>
          <Star size={18} color={palette.sunshine.deep} fill={palette.sunshine.base} />
          <AppText variant="label" color={palette.sunshine.deep} style={{ fontFamily: fonts.black }}>
            {`${total.earned}/${total.max}`}
          </AppText>
        </View>
      </View>

      <GoalPanel stars={stars} onPick={(land) => goTo(MAP_PAGES.findIndex((p) => p.land === land))} />

      <View style={styles.sign}>
        <Arrow icon={ChevronLeft} label="Map before" disabled={place.index === 0} onPress={() => travel(-1)} />
        <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
          <View style={styles.landInfo}>
            <AppText variant="caption" color={hue.deep} style={{ fontFamily: fonts.black }}>
              {`${chapter.bonus ? 'Bonus land' : `Land ${chapter.number}`}${page.parts > 1 ? ` · Part ${page.part}` : ''}`}
            </AppText>
            {plus ? (
              <PlusTag />
            ) : (
              <View style={styles.landInfo} accessible accessibilityLabel={`${cs.earned} of ${cs.max} stars`}>
                <Star size={13} color={palette.sunshine.deep} fill={palette.sunshine.base} />
                <AppText variant="caption" style={{ fontFamily: fonts.black }}>
                  {`${cs.earned}/${cs.max}`}
                </AppText>
              </View>
            )}
          </View>
          <AppText
            variant={width < 350 ? 'subheading' : 'heading'}
            numberOfLines={1}
            style={{ fontFamily: fonts.black }}>
            {chapter.land}
          </AppText>
        </View>
        <Arrow
          icon={ChevronRight}
          label="Next map"
          disabled={place.index === MAP_PAGES.length - 1}
          onPress={() => travel(1)}
        />
      </View>

      <View style={{ flex: 1 }} {...swipe.panHandlers}>
        <SlideIn key={page.id} from={place.from} distance={90} style={{ flex: 1 }}>
          <LandMap
            page={page}
            flip={place.index % 2 === 1}
            stars={stars}
            plus={plus}
            moAt={next?.id ?? null}
            text={intro ? 'Win 4 keys, open Brain Fog Castle and clear the fog for good!' : chapter.blurb}
            mustRead={intro}
            onOpen={(level) => (plus ? router.push('/plus') : openLevel(level.id))}
          />
        </SlideIn>
      </View>

      {plus ? (
        <Button label="See what’s in Plus" icon={Sparkles} onPress={() => router.push('/plus')} />
      ) : next ? (
        <Button
          label={
            (stars[next.id] ?? 0) > 0
              ? `Replay level ${next.number}`
              : started
                ? `Play level ${next.number}`
                : 'Start the story'
          }
          icon={Play}
          hue={chapter.hue}
          onPress={() => openLevel(next.id)}
          accessibilityHint={next.title}
        />
      ) : (
        <Button label={`Free ${gate} to open`} icon={Lock} hue={chapter.hue} disabled onPress={() => {}} />
      )}
    </Screen>
  );
}

function Arrow({
  icon: Icon,
  label,
  disabled,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Chunky
      color={colors.surface}
      edge={colors.border}
      outline={colors.border}
      depth={4}
      corner={16}
      sound={false}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={disabled && { opacity: 0.35 }}
      faceStyle={styles.arrow}>
      <Icon size={26} color={colors.text} strokeWidth={3} />
    </Chunky>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  book: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: palette.lavender.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: palette.sunshine.soft,
    borderWidth: 2,
    borderColor: palette.sunshine.base,
  },
  sign: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  landInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  arrow: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
});
