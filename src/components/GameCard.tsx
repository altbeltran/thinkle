import { Trophy } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { GameDefinition } from '@/games/registry';
import { useReduceMotion } from '@/hooks/useMotion';
import { colors, fonts, palette, radius, type Hue } from '@/theme/tokens';
import { resourceFor } from '@/world/rewards';
import { RESOURCES } from '@/world/resources';
import { GameArt } from './game/GameArt';
import { AppText } from './ui/AppText';
import { Chunky } from './ui/Chunky';
import { ResourceIcon } from './world/ResourceIcon';

export interface GameCardProps {
  game: GameDefinition;
  onPress: () => void;
  best?: number;
  badge?: string;
}

/** A game on the Play tab: its picture, name, your best score and what it earns for the village. */
export function GameCard({ game, onPress, best, badge }: GameCardProps) {
  const earns = resourceFor(game.id);
  return (
    <GridTile
      hue={game.hue}
      name={game.name}
      art={
        <View>
          <GameArt id={game.id} size={58} />
          <View style={styles.earns}>
            <ResourceIcon id={earns} size={24} />
          </View>
        </View>
      }
      badge={badge}
      onPress={onPress}
      label={`${game.name}. ${game.tagline}. Skill: ${game.skill}. Earns ${RESOURCES.find((r) => r.id === earns)!.name}.${best ? ` Best score ${best}.` : ''}${badge ? ` ${badge}.` : ''}`}
      hint="Opens the game">
      {best ? (
        <View style={styles.best}>
          <Trophy size={12} color={colors.text} strokeWidth={2.6} />
          <AppText variant="caption" style={styles.small}>
            {best}
          </AppText>
        </View>
      ) : (
        <AppText variant="caption" style={styles.small}>
          {game.skill}
        </AppText>
      )}
    </GridTile>
  );
}

export interface GridTileProps {
  hue: Hue;
  name: string;
  art: ReactNode;
  badge?: string;
  label: string;
  hint?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** One small line under the name. */
  children?: ReactNode;
}

/** A square, colorful button in a grid. Its picture wiggles as you press it. */
export function GridTile({ hue, name, art, badge, label, hint, onPress, style, children }: GridTileProps) {
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const tilt = useSharedValue(0);
  const wiggle = () => {
    if (reduceMotion) return;
    tilt.value = withSequence(
      withTiming(-9, { duration: 70 }),
      withTiming(8, { duration: 90 }),
      withSpring(0, { damping: 5, stiffness: 260 }),
    );
  };
  const artStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.value}deg` }] }));
  return (
    <Chunky
      color={palette[hue].base}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPressIn={wiggle}
      onPress={onPress}
      style={style}
      faceStyle={styles.tile}>
      <Animated.View style={artStyle}>{art}</Animated.View>
      <AppText
        variant="label"
        center
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.name, width < 380 && styles.narrow, width < 350 && styles.narrowest]}>
        {name}
      </AppText>
      {children}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: palette[hue].deep }]}>
          <AppText variant="caption" color="#FFFFFF" style={styles.badgeText}>
            {badge}
          </AppText>
        </View>
      ) : null}
    </Chunky>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', paddingTop: 12, paddingBottom: 8, paddingHorizontal: 4 },
  name: { fontFamily: fonts.black, marginTop: 4 },
  // Three in a row on a narrow phone: the longest name is Rainbow Math
  narrow: { fontSize: 12.8 },
  narrowest: { fontSize: 11 },
  small: { fontFamily: fonts.heavy, lineHeight: 16 },
  best: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  earns: {
    position: 'absolute',
    right: -14,
    bottom: -4,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  badge: {
    position: 'absolute',
    top: -8,
    alignSelf: 'center',
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: { fontFamily: fonts.black, fontSize: 11, lineHeight: 14 },
});
