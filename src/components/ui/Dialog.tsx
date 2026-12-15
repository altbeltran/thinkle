import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, shadows, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

export interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  /** Called for backdrop taps and the Android back button. Defaults to onCancel. */
  onDismiss?: () => void;
  destructive?: boolean;
}

/** Cross-platform confirm dialog (Alert.alert is not available on web). */
export function Dialog({
  visible,
  title,
  message,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  onDismiss,
  destructive,
}: DialogProps) {
  const dismiss = onDismiss ?? onCancel;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismiss ?? onConfirm}
      statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessibilityLabel="Close dialog"
          accessibilityRole="button"
        />
        <View style={[styles.sheet, shadows.raised]} accessibilityViewIsModal>
          {children}
          <AppText variant="heading" center>
            {title}
          </AppText>
          {message ? (
            <AppText center color={colors.textMuted}>
              {message}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <Button label={confirmLabel} onPress={onConfirm} hue={destructive ? 'coral' : undefined} fullWidth />
            {cancelLabel && onCancel ? (
              <Button label={cancelLabel} onPress={onCancel} variant="secondary" fullWidth />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    alignItems: 'center',
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
});
