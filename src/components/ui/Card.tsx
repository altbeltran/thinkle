import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, palette, radius, shadows, spacing, type Hue } from '@/theme/tokens';

export interface CardProps extends ViewProps {
  hue?: Hue;
  /** `tint` uses the hue's soft color as background. */
  tone?: 'plain' | 'tint';
  padded?: boolean;
  elevated?: boolean;
}

export function Card({ hue, tone = 'plain', padded = true, elevated = true, style, ...rest }: CardProps) {
  const bg = tone === 'tint' && hue ? palette[hue].soft : colors.surface;
  const border = tone === 'tint' && hue ? palette[hue].base + '55' : colors.border;
  return (
    <View
      {...rest}
      style={[
        styles.card,
        { backgroundColor: bg, borderColor: border },
        padded && { padding: spacing.lg },
        elevated && shadows.soft,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
});
