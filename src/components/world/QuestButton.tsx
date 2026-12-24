import { ScrollText } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chunky } from '@/components/ui/Chunky';
import { useWorld } from '@/store/world';
import { colors, fonts, palette } from '@/theme/tokens';
import { QUESTS_FROM_CASTLE, doneCount } from '@/world/quests';

/** Opens the quests. A number shows how many are ready to collect. */
export function QuestButton({ onPress }: { onPress: () => void }) {
  const open = useWorld((s) => s.castle >= QUESTS_FROM_CASTLE);
  const done = useWorld((s) => doneCount(s.quests));
  if (!open) return null;
  return (
    <Chunky
      color={colors.surface}
      outline={palette.lavender.base}
      edge={palette.lavender.base}
      depth={5}
      corner={20}
      accessibilityLabel={`Quests${done ? `, ${done} to collect` : ''}`}
      onPress={onPress}
      style={styles.button}
      faceStyle={styles.face}>
      <ScrollText size={22} color={palette.lavender.deep} strokeWidth={2.5} />
      <AppText variant="caption" style={styles.word}>
        Quests
      </AppText>
      {done > 0 ? (
        <View style={styles.badge}>
          <AppText variant="caption" color="#FFFFFF" style={styles.count}>
            {done}
          </AppText>
        </View>
      ) : null}
    </Chunky>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: 'flex-end', marginBottom: 8 },
  face: { width: 68, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 1 },
  word: { fontFamily: fonts.heavy, lineHeight: 16 },
  badge: {
    position: 'absolute',
    top: -9,
    right: -7,
    minWidth: 26,
    height: 26,
    paddingHorizontal: 6,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.coral.deep,
  },
  count: { fontFamily: fonts.black, lineHeight: 16 },
});
