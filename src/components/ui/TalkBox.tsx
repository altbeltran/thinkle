import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, palette, radius, shadows, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { PopIn } from './PopIn';

export interface TalkBoxProps {
  text: string;
  /** Who is speaking. Nobody = the storyteller. */
  who?: string;
  /** Color of the frame, the name and the dots. */
  color?: string;
  edge?: string;
  /** Which line this is, for the dots. */
  index?: number;
  count?: number;
  /** Lines of text there is always room for, so the box doesn't jump. */
  lines?: number;
  /** Tapping the box goes on. Without it, the box only talks. */
  onNext?: () => void;
  /** Buttons under the text. */
  children?: ReactNode;
}

/** Someone talking: one line at a time, in a box at the bottom of the screen. */
export function TalkBox({
  text,
  who,
  color = palette.lavender.deep,
  edge = palette.lavender.base,
  index = 0,
  count = 1,
  lines = 3,
  onNext,
  children,
}: TalkBoxProps) {
  return (
    <Pressable
      disabled={!onNext}
      onPress={onNext}
      accessible={!children}
      accessibilityRole={onNext ? 'button' : 'text'}
      accessibilityLabel={who ? `${who} says: ${text}` : text}
      accessibilityHint={onNext ? 'Shows the next line' : undefined}
      style={[styles.box, shadows.raised, { borderColor: edge }]}>
      {who ? (
        <View style={[styles.name, { backgroundColor: color }]}>
          <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
            {who}
          </AppText>
        </View>
      ) : null}
      <PopIn key={text} style={{ minHeight: 24 * lines, justifyContent: 'center' }}>
        <AppText style={styles.text} accessibilityLiveRegion="polite">
          {text}
        </AppText>
      </PopIn>
      {count > 1 || onNext ? (
        <View style={styles.foot} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.dots}>
            {count > 1
              ? Array.from({ length: count }, (_, i) => (
                  <View
                    key={i}
                    style={[styles.dot, i <= index && { backgroundColor: edge }, i === index && styles.dotNow]}
                  />
                ))
              : null}
          </View>
          {onNext ? (
            <AppText variant="caption" color={colors.textMuted}>
              Tap to continue
            </AppText>
          ) : null}
        </View>
      ) : null}
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  name: {
    position: 'absolute',
    top: -14,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  text: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  dotNow: { width: 18 },
});
