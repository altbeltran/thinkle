import { router, type Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

/** Back button and title for pages opened from the tabs. */
export function PageHeader({ kicker, title, backTo = '/home' }: { kicker?: string; title: string; backTo?: Href }) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(backTo))}
        hitSlop={6}
        style={styles.round}>
        <ArrowLeft size={24} color={colors.text} strokeWidth={2.6} />
      </Pressable>
      <View style={{ flex: 1 }}>
        {kicker ? (
          <AppText variant="caption" color={colors.textMuted} style={{ fontFamily: fonts.bold }}>
            {kicker}
          </AppText>
        ) : null}
        <AppText variant="title">{title}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
