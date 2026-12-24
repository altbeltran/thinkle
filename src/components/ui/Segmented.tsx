import { StyleSheet, View } from 'react-native';

import { tapFeedback } from '@/lib/feedback';
import { colors, fonts, palette, radius, shadows, touchTarget, type Hue } from '@/theme/tokens';
import { AppText } from './AppText';
import { Bouncy } from './Bouncy';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export interface SegmentedProps<T extends string> {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  hue?: Hue;
}

/** Accessible single-choice control (radio group). */
export function Segmented<T extends string>({ label, options, value, onChange, hue = 'lavender' }: SegmentedProps<T>) {
  // Five choices only fit when a longer word gets more room than a short one.
  const crowded = options.length > 4;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.wrap}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Bouncy
            key={o.value}
            scaleTo={0.93}
            accessibilityRole="radio"
            accessibilityLabel={o.hint ? `${o.label}, ${o.hint}` : o.label}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => {
              tapFeedback();
              onChange(o.value);
            }}
            style={[
              styles.item,
              crowded && styles.crowded,
              selected && [styles.selected, { borderColor: palette[hue].base }, shadows.soft],
            ]}>
            <AppText
              variant="label"
              color={selected ? palette[hue].deep : colors.textMuted}
              style={{ fontFamily: selected ? fonts.heavy : fonts.bold }}
              numberOfLines={1}>
              {o.label}
            </AppText>
            {o.hint ? (
              <AppText
                variant="caption"
                color={colors.textMuted}
                numberOfLines={1}
                style={{ fontSize: 11, lineHeight: 14 }}>
                {o.hint}
              </AppText>
            ) : null}
          </Bouncy>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  item: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  crowded: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', paddingHorizontal: 2 },
  selected: {
    backgroundColor: colors.surface,
  },
});
