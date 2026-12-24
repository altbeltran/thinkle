import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { PlusTag } from '@/components/plus/PlusTag';
import { tapFeedback } from '@/lib/feedback';
import { colors, fonts, spacing, type Hue } from '@/theme/tokens';
import { AppText } from './AppText';
import { Bouncy } from './Bouncy';
import { IconBubble } from './IconBubble';

export interface LinkRowProps {
  icon: LucideIcon;
  hue: Hue;
  title: string;
  body: string;
  /** Marks the row as part of Plus, for people who don't have it. */
  plus?: boolean;
  divider?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/** A tappable line in a card: icon, title, one line of detail. */
export function LinkRow({ icon, hue, title, body, plus, divider, disabled, onPress }: LinkRowProps) {
  return (
    <Bouncy
      scaleTo={0.98}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}${plus ? ' Part of Thinkle Plus.' : ''}`}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      style={[styles.row, divider && styles.divider, disabled && { opacity: 0.5 }]}>
      <IconBubble icon={icon} hue={hue} size={36} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <AppText variant="label" style={{ fontFamily: fonts.heavy, flexShrink: 1 }}>
            {title}
          </AppText>
          {plus ? <PlusTag /> : null}
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={2} style={{ lineHeight: 16 }}>
          {body}
        </AppText>
      </View>
      <ChevronRight size={18} color={colors.textMuted} strokeWidth={2.6} />
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 60,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
});
