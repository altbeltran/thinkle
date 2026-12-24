import { Hammer, Lock, Star, TreeDeciduous } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Bob } from '@/components/ui/Bob';
import { getBuilding, type BuildingId } from '@/world/buildings';
import { colors, fonts, palette, radius } from '@/theme/tokens';

/** Short names, so signs stay small on the map. */
const SHORT: Record<BuildingId, string> = {
  castle: 'Castle',
  academy: 'Academy',
  arena: 'Arena',
  sanctuary: 'Sanctuary',
  workshop: 'Workshop',
  hall: 'Hall',
  mine: 'Mine',
  garden: 'Garden',
  market: 'Market',
  lab: 'Lab',
};

/** The sign in front of a building. It turns yellow, with a hammer, when the building can grow. */
export function BuildingSign({
  id,
  level,
  detail,
  ready,
}: {
  id: BuildingId;
  level?: number;
  detail?: string;
  ready: boolean;
}) {
  const sign = (
    <View style={[styles.sign, ready && styles.ready]}>
      {ready ? (
        <Hammer size={15} color={colors.text} strokeWidth={2.8} />
      ) : level ? (
        <View style={styles.star}>
          <Star size={24} color={palette.sunshine.deep} fill={palette.sunshine.base} strokeWidth={1.8} />
          <AppText variant="caption" style={styles.level}>
            {level}
          </AppText>
        </View>
      ) : null}
      <AppText variant="label" numberOfLines={1} style={styles.name}>
        {ready && id === 'castle' ? 'Ready to grow!' : SHORT[id]}
      </AppText>
      {detail && !ready ? (
        <AppText variant="caption" numberOfLines={1} style={styles.detail}>
          {detail}
        </AppText>
      ) : null}
    </View>
  );
  // Only the castle's sign moves: one thing at a time asks for attention.
  return ready && id === 'castle' ? <Bob>{sign}</Bob> : sign;
}

export function ParkSign() {
  return (
    <View style={styles.sign}>
      <TreeDeciduous size={16} color={palette.mint.deep} strokeWidth={2.6} />
      <AppText variant="label" numberOfLines={1} style={styles.name}>
        Your park
      </AppText>
    </View>
  );
}

export function FogSign({ level }: { level: number }) {
  return (
    <View style={[styles.sign, styles.locked]} accessibilityLabel={getBuilding('castle').name}>
      <Lock size={13} color={colors.text} strokeWidth={2.8} />
      <AppText variant="caption" numberOfLines={1} style={styles.name}>
        {`Castle level ${level}`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 26,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: palette.lavender.base,
  },
  ready: { backgroundColor: palette.sunshine.base, borderColor: '#FFFFFF', minHeight: 32 },
  locked: { borderColor: '#C9C3DA' },
  name: { fontFamily: fonts.black, lineHeight: 18 },
  detail: { fontFamily: fonts.heavy, lineHeight: 16, color: colors.textMuted },
  star: { width: 24, height: 24, marginLeft: -6, alignItems: 'center', justifyContent: 'center' },
  level: { position: 'absolute', fontFamily: fonts.black, fontSize: 12, lineHeight: 14, paddingTop: 2 },
});
