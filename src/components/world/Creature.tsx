import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { PopIn } from '@/components/ui/PopIn';
import { haptic, playSound } from '@/lib/feedback';
import { getMonster, type MonsterId } from '@/monsters/catalog';
import type { Look } from '@/monsters/friends';
import { colors, palette, radius } from '@/theme/tokens';
import type { Spot } from '@/world/map';

/** How long a speech bubble stays up. */
const LINE_MS = 3500;
const BUBBLE = 176;

/** A creature standing on the map. Tap it, and it hops and says something. */
export function Creature({
  id,
  look,
  at,
  scale,
  moving,
  big = false,
}: {
  id: MonsterId;
  look: Look;
  at: Spot;
  scale: number;
  moving: boolean;
  /** The companion is a little bigger, since it stands in front. */
  big?: boolean;
}) {
  const monster = getMonster(id);
  const [taps, setTaps] = useState(0);
  const [talking, setTalking] = useState(false);
  const size = Math.max(big ? 46 : 44, (big ? 58 : 50) * scale);
  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => setTalking(false), LINE_MS);
    return () => clearTimeout(timer);
  }, [talking, taps]);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.spot, { left: at.x * scale - size / 2, top: at.y * scale - size * 0.93 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${monster.name}. Say hello`}
        onPress={() => {
          playSound(monster.voice);
          haptic('tap');
          setTaps((n) => n + 1);
          setTalking(true);
        }}>
        <View pointerEvents="none">
          <Monster
            monster={monster}
            mood="freed"
            look={look}
            size={size}
            hopKey={taps}
            animated={moving}
            ambience={false}
          />
        </View>
      </Pressable>
      {talking ? (
        <View pointerEvents="none" style={[styles.above, { bottom: size + 6, left: size / 2 - BUBBLE / 2 }]}>
          <PopIn key={taps}>
            <View style={styles.bubble} accessibilityLiveRegion="polite">
              <AppText variant="label" center>
                {monster.lines[(taps - 1) % monster.lines.length]}
              </AppText>
              <View style={styles.tail} />
            </View>
          </PopIn>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  above: { position: 'absolute', width: BUBBLE, alignItems: 'center' },
  bubble: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: palette.mint.base,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  tail: {
    position: 'absolute',
    bottom: -7,
    width: 12,
    height: 12,
    backgroundColor: colors.surface,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: palette.mint.base,
    transform: [{ rotate: '45deg' }],
  },
});
