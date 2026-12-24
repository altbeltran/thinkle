import { Crown, KeyRound, Lock, Shield, Sparkles, Star } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Student } from '@/components/Student';
import { AppText } from '@/components/ui/AppText';
import { Bob } from '@/components/ui/Bob';
import { Chunky } from '@/components/ui/Chunky';
import { LandScene } from '@/components/world/LandScene';
import { getMonster } from '@/monsters/catalog';
import { type Chapter, type StoryLevel } from '@/story/chapters';
import { lastLevel, type MapPage } from '@/story/goal';
import { isUnlocked, type StarMap } from '@/story/rules';
import { colors, fonts, palette, radius } from '@/theme/tokens';
import { shade } from '@/theme/shade';
import { Monster } from './Monster';

/**
 * Where each level sits, as a share of the map's width and of the height left between the text at
 * the top and the bottom edge. The mini-boss (or the final boss) waits at the end of the road.
 */
const SPOTS: readonly (readonly [x: number, y: number])[] = [
  [0.17, 0.93],
  [0.52, 1],
  [0.83, 0.66],
  [0.43, 0.44],
  [0.7, 0],
];
/** Below this height (small phones) the land's text is left out, to give the road the room. */
const ROOM_FOR_TEXT = 330;

/** How much bigger a mini-boss's stop is, and the final boss's. */
const BOSS = { mini: 1.35, final: 1.6 } as const;

const BOSS_LABEL = { mini: 'mini-boss', final: 'the final boss' } as const;

interface Point {
  x: number;
  y: number;
}

/** A smooth road through the points. */
function road(points: Point[]): string {
  return points.slice(1).reduce((d, p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[i];
    const next = points[Math.min(points.length - 1, i + 2)];
    const c1 = { x: b.x + (p.x - a.x) / 5, y: b.y + (p.y - a.y) / 5 };
    const c2 = { x: p.x - (next.x - b.x) / 5, y: p.y - (next.y - b.y) / 5 };
    return `${d} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p.x} ${p.y}`;
  }, `M${points[0].x} ${points[0].y}`);
}

export interface LandMapProps {
  page: MapPage;
  /** Mirrors the road and the scenery, so it doesn't always bend the same way. */
  flip: boolean;
  stars: StarMap;
  /** The land comes with Plus and this player doesn't have it. */
  plus: boolean;
  /** Where you stand: the level to play next in this land. */
  moAt: string | null;
  text: string;
  /** Show the text even on a small phone. */
  mustRead: boolean;
  onOpen: (level: StoryLevel) => void;
}

/** One land, or half of it, as a game map: a winding road with a stop for every level, and you at the next one. */
export function LandMap({ page, flip, stars, plus, moAt, text, mustRead, onOpen }: LandMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const { land: chapter, levels } = page;
  const hue = palette[chapter.hue];
  const stop = Math.round(Math.min(66, Math.max(44, height * 0.15)));
  const showText = mustRead || height >= ROOM_FOR_TEXT;
  const end = levels[levels.length - 1].boss ?? 'mini';
  const top = (showText ? 56 : 10) + (stop * BOSS[end]) / 2;
  // Leaves room under the lowest stop for its star plate and the board's own edge.
  const bottom = height - stop / 2 - 40;
  const spots = levels.map((_, i): Point => {
    const [x, y] = SPOTS[Math.min(i, SPOTS.length - 1)];
    return { x: (flip ? 1 - x : x) * width, y: top + y * (bottom - top) };
  });
  const cleared = levels.filter((l) => (stars[l.id] ?? 0) > 0).length;
  const start: Point = { x: flip ? width + 20 : -20, y: bottom };

  return (
    <View
      style={[styles.board, { borderColor: hue.base, borderBottomColor: shade(hue.base) }]}
      onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <LandScene landId={chapter.id} hue={chapter.hue} deep={page.part > 1} />
      {width > 0 ? (
        <>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={road([start, ...spots])} stroke="#E2C9A0" strokeWidth={22} fill="none" strokeLinecap="round" />
            <Path d={road([start, ...spots])} stroke="#FFF4DC" strokeWidth={16} fill="none" strokeLinecap="round" />
            {cleared > 0 ? (
              <Path
                d={road([start, ...spots.slice(0, Math.min(cleared + 1, spots.length))])}
                stroke={hue.deep}
                strokeWidth={5}
                strokeDasharray="1 12"
                fill="none"
                strokeLinecap="round"
              />
            ) : null}
          </Svg>
          {levels.map((level, i) => (
            <Stop
              key={level.id}
              level={level}
              chapter={chapter}
              at={spots[i]}
              size={level.boss ? Math.round(stop * BOSS[level.boss]) : stop}
              stars={stars[level.id] ?? 0}
              state={plus ? 'plus' : isUnlocked(level.id, stars) ? 'open' : 'locked'}
              next={level.id === moAt}
              roomOnRight={spots[i].x < width / 2}
              onPress={() => onOpen(level)}
            />
          ))}
          {showText ? (
            <View style={styles.text} pointerEvents="none">
              <AppText variant="caption" center style={{ fontFamily: fonts.bold }}>
                {text}
              </AppText>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function Stop({
  level,
  chapter,
  at,
  size,
  stars,
  state,
  next,
  roomOnRight,
  onPress,
}: {
  level: StoryLevel;
  chapter: Chapter;
  at: Point;
  size: number;
  stars: number;
  state: 'open' | 'locked' | 'plus';
  next: boolean;
  roomOnRight: boolean;
  onPress: () => void;
}) {
  const hue = palette[chapter.hue];
  const cleared = stars > 0;
  const open = state === 'open';
  const label =
    state === 'plus'
      ? `Level ${level.number}, ${level.title}. Part of Thinkle Plus`
      : open
        ? `Level ${level.number}, ${level.title}${level.boss ? `, ${BOSS_LABEL[level.boss]}` : ''}, ${
            cleared ? `${stars} of 3 stars` : next ? 'next to play' : 'not beaten yet'
          }`
        : `Level ${level.number}, locked`;
  const studentSize = Math.round(size * (level.boss ? 1.05 : 1.35));
  // You stand on the next level's stop. A stop near the top edge has no room above, so there you wait beside it.
  const PlateIcon = level.boss === 'final' ? Crown : chapter.key && level === lastLevel(chapter) ? KeyRound : Shield;
  const studentPlace = level.boss
    ? { top: size - studentSize * 0.9, left: 60 + (roomOnRight ? size / 2 - 2 : -size / 2 - studentSize + 2) }
    : { top: -studentSize * 0.72, left: 60 - studentSize / 2 };

  return (
    <View style={[styles.stop, { left: at.x - 60, top: at.y - size / 2 }]} pointerEvents="box-none">
      <Chunky
        color={open ? (next ? palette.sunshine.base : cleared ? hue.base : colors.surface) : colors.surfaceMuted}
        edge={open && !next && !cleared ? hue.base : undefined}
        outline={open ? '#FFFFFF' : colors.border}
        corner={size / 2}
        disabled={state === 'locked'}
        accessibilityLabel={label}
        accessibilityState={{ disabled: state === 'locked' }}
        onPress={onPress}
        hitSlop={4}
        style={{ width: size, height: size + 5 }}
        faceStyle={styles.face}>
        {state === 'plus' ? (
          <Sparkles size={size * 0.42} color={palette.lavender.deep} strokeWidth={2.4} />
        ) : open ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Monster
              monster={getMonster(level.monsterId)}
              mood={cleared && !level.runsAway ? 'freed' : 'muddled'}
              size={size * 0.82}
              animated={false}
            />
          </View>
        ) : (
          <Lock size={size * 0.38} color={colors.textMuted} strokeWidth={2.4} />
        )}
      </Chunky>

      <View
        style={[styles.plate, next && { borderColor: palette.sunshine.deep }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        {level.boss ? <PlateIcon size={13} color={colors.text} strokeWidth={2.6} /> : null}
        <AppText variant="caption" style={styles.number}>
          {level.number}
        </AppText>
        {open
          ? [1, 2, 3].map((n) => (
              <Star
                key={n}
                size={11}
                color={n <= stars ? palette.sunshine.deep : colors.textMuted}
                fill={n <= stars ? palette.sunshine.base : 'transparent'}
              />
            ))
          : null}
      </View>

      {next ? (
        <View pointerEvents="none" style={[styles.mo, studentPlace]}>
          <Bob by={7} duration={550}>
            <Student size={studentSize} mood="excited" animated={false} />
          </Bob>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flex: 1,
    minHeight: 220,
    borderRadius: radius.xl,
    borderWidth: 3,
    borderBottomWidth: 9,
    overflow: 'hidden',
  },
  text: {
    position: 'absolute',
    top: 9,
    left: 9,
    right: 9,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  stop: { position: 'absolute', width: 120, alignItems: 'center' },
  face: { alignItems: 'center', justifyContent: 'center' },
  plate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: -7,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  number: { fontFamily: fonts.black, lineHeight: 16, marginRight: 2 },
  mo: { position: 'absolute' },
});
