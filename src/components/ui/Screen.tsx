import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, maxContentWidth, spacing } from '@/theme/tokens';
import { Backdrop } from './Backdrop';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Extra bottom space, e.g. for the floating tab bar. */
  bottomInset?: number;
  background?: string;
  decorated?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Pinned to the bottom, outside the scroll area — for the screen's main action, so it's always in reach. */
  footer?: ReactNode;
  /** Smaller gaps and edges, for game screens on short phones. */
  tight?: boolean;
  /** Slowly drifting, twinkling background — for menu screens only, not games. */
  lively?: boolean;
  /** A scene of its own behind the page, instead of the soft shapes. */
  backdrop?: ReactNode;
}

/** Safe-area aware, centred, max-width page container. */
export function Screen({
  children,
  scroll = true,
  bottomInset = 0,
  background = colors.background,
  decorated = true,
  contentStyle,
  footer,
  tight = false,
  lively = false,
  backdrop,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + (tight ? spacing.xs : spacing.md),
    paddingBottom: footer ? spacing.lg : insets.bottom + (tight ? spacing.sm : spacing.xl) + bottomInset,
    paddingLeft: insets.left + spacing.lg,
    paddingRight: insets.right + spacing.lg,
  };
  return (
    <View style={[styles.root, { backgroundColor: background }]}>
      {backdrop ?? (decorated ? <Backdrop lively={lively} /> : null)}
      {scroll ? (
        <ScrollView
          contentContainerStyle={[padding, styles.scrollContent]}
          // A page that fits stays still, so dragging something in a game never pulls the page along.
          alwaysBounceVertical={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.inner, tight && styles.innerTight, contentStyle]}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.fill, padding]}>
          <View style={[styles.inner, tight && styles.innerTight, styles.fill, contentStyle]}>{children}</View>
        </View>
      )}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: background,
              paddingBottom: insets.bottom + spacing.md,
              paddingLeft: insets.left + spacing.lg,
              paddingRight: insets.right + spacing.lg,
            },
          ]}>
          <View style={styles.inner}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  footer: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(48,48,71,0.06)',
  },
  inner: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: spacing.lg },
  innerTight: { gap: spacing.sm },
});
