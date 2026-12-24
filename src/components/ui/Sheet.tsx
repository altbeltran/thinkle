import { X } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/hooks/useMotion';
import { colors, maxContentWidth, radius, shadows, spacing } from '@/theme/tokens';

/** A panel that comes up from the bottom, for a closer look at something without leaving the page. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.back}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <Panel onClose={onClose}>{children}</Panel>
      </View>
    </Modal>
  );
}

function Panel({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const up = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    up.set(reduceMotion ? 1 : withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) }));
  }, [up, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * 90 }] }));
  return (
    <Animated.View
      style={[styles.sheet, shadows.raised, { maxHeight: height - insets.top - spacing.xs }, style]}
      accessibilityViewIsModal>
      {/* Panels are made to fit. This only scrolls when large text makes one taller than the phone. */}
      <ScrollView
        alwaysBounceVertical={false}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}>
        {children}
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        hitSlop={6}
        style={styles.close}>
        <X size={22} color={colors.text} strokeWidth={2.8} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.overlay },
  sheet: {
    width: '100%',
    maxWidth: maxContentWidth,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  close: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
});
