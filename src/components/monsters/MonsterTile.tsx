import { ChevronsUp, Footprints } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Monster } from '@/components/story/Monster';
import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { tapFeedback } from '@/lib/feedback';
import { getMonster, type MonsterId } from '@/monsters/catalog';
import { TOP_LOOK, type Friend } from '@/monsters/friends';
import { colors, fonts, palette, radius } from '@/theme/tokens';
import { SKILL_HUE } from './look';

/** One creature in the collection. Until you meet it, only its shape shows. */
export function MonsterTile({
  id,
  friend,
  met,
  walking,
  ready,
  size,
  onPress,
}: {
  id: MonsterId;
  friend: Friend;
  met: boolean;
  /** It is the companion. */
  walking: boolean;
  /** It can grow now. */
  ready: boolean;
  size: number;
  onPress: () => void;
}) {
  const monster = getMonster(id);
  const hue = palette[SKILL_HUE[monster.skill]];
  const picture = Math.min(size - 8, 96);
  return (
    <Bouncy
      scaleTo={0.92}
      accessibilityRole="button"
      accessibilityLabel={
        met
          ? `${monster.name}, look ${friend.look} of ${TOP_LOOK}${walking ? ', walks with you' : ''}${ready ? ', ready to grow' : ''}`
          : `Someone who likes ${monster.skill} games. You haven’t met yet.`
      }
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={[
        styles.tile,
        { width: size },
        met ? { backgroundColor: hue.soft, borderColor: hue.base } : null,
        ready ? styles.ready : null,
      ]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        <Monster
          monster={monster}
          mood="freed"
          look={friend.wears}
          unknown={!met}
          size={picture}
          animated={false}
          ambience={false}
        />
      </View>
      <AppText
        variant="caption"
        numberOfLines={1}
        color={met ? colors.text : colors.textMuted}
        style={{ fontFamily: fonts.black, fontSize: 12, lineHeight: 15 }}>
        {met ? (monster.short ?? monster.name) : '?'}
      </AppText>
      <View style={styles.looks}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={[styles.dot, met && n <= friend.look ? { backgroundColor: hue.deep } : null]} />
        ))}
      </View>
      {ready ? (
        <View style={[styles.badge, { backgroundColor: palette.sunshine.base }]}>
          <ChevronsUp size={16} color={colors.text} strokeWidth={3.4} />
        </View>
      ) : null}
      {walking ? (
        <View style={[styles.badge, styles.walking]}>
          <Footprints size={14} color="#FFFFFF" strokeWidth={2.8} />
        </View>
      ) : null}
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    gap: 3,
    paddingTop: 4,
    paddingBottom: 8,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  ready: { borderColor: palette.sunshine.base, borderWidth: 3, paddingTop: 3, paddingBottom: 7 },
  looks: { flexDirection: 'row', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(48, 48, 71, 0.16)' },
  badge: {
    position: 'absolute',
    top: -7,
    right: -5,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walking: { right: undefined, left: -5, backgroundColor: palette.mint.deep },
});
