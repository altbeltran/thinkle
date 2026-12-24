import { X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Mo } from '@/components/Mo';
import type { Mood } from '@/components/student/art';
import { AppText } from '@/components/ui/AppText';
import { PopIn } from '@/components/ui/PopIn';
import { colors, fonts, palette, radius, shadows, spacing } from '@/theme/tokens';

/** One short line from Mo, in a bubble that can always be closed. */
export function GuideHint({
  text,
  mood = 'happy',
  closeLabel = 'Close',
  onClose,
}: {
  text: string;
  mood?: Mood;
  closeLabel?: string;
  onClose?: () => void;
}) {
  return (
    <PopIn key={text}>
      <View style={[styles.bubble, shadows.raised]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Mo mood={mood} size={44} />
        </View>
        <AppText variant="label" accessibilityLiveRegion="polite" style={styles.text}>
          {text}
        </AppText>
        {onClose ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            onPress={onClose}
            hitSlop={8}
            style={styles.close}>
            <X size={18} color={colors.textMuted} strokeWidth={3} />
          </Pressable>
        ) : null}
      </View>
    </PopIn>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 58,
    paddingLeft: spacing.xs,
    paddingRight: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    borderColor: palette.lavender.base,
    backgroundColor: colors.surface,
  },
  text: { flex: 1, fontFamily: fonts.heavy, fontSize: 15, lineHeight: 20 },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});
