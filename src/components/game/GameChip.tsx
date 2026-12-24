import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Bouncy } from '@/components/ui/Bouncy';
import { tapFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';

/** One choice in a row of games: a picture and a name. */
export function GameChip({
  selected,
  label,
  onPress,
  children,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Bouncy
      scaleTo={0.92}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={[styles.gameChip, selected && { borderColor: palette.coral.deep, backgroundColor: palette.coral.soft }]}>
      {children}
      <AppText
        variant="caption"
        center
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        color={selected ? palette.coral.deep : colors.text}
        style={{ fontFamily: selected ? fonts.black : fonts.bold, fontSize: label.length > 11 ? 11 : 12.5 }}>
        {label}
      </AppText>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  gameChip: {
    width: 96,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
