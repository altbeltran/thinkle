import { Sparkles } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { fonts, palette, radius } from '@/theme/tokens';

/** Marks something as part of Plus. Always this sparkle and word; a padlock means "beat the level before it". */
export function PlusTag() {
  return (
    <View style={styles.tag}>
      <Sparkles size={11} color={palette.lavender.deep} strokeWidth={2.8} />
      <AppText variant="caption" color={palette.lavender.deep} style={styles.text}>
        Plus
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: palette.lavender.base,
    backgroundColor: palette.lavender.soft,
  },
  text: { fontFamily: fonts.black, fontSize: 11, lineHeight: 15 },
});
