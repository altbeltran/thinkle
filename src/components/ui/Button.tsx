import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { haptic, playSound } from '@/lib/feedback';
import { colors, fonts, palette, radius, touchTarget, type Hue } from '@/theme/tokens';
import { AppText } from './AppText';
import { Bouncy } from './Bouncy';

/** `sunny` is the bright yellow call to action, for use on solid brand-colored cards. */
type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'sunny';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  hue?: Hue;
  size?: 'md' | 'lg';
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  /** Plays the soft tap sound (default true). */
  sound?: boolean;
}

function scheme(variant: Variant, hue?: Hue) {
  const h = hue ? palette[hue] : null;
  switch (variant) {
    case 'primary':
      return { bg: h ? h.deep : colors.primary, edge: h ? shade(h.deep) : colors.primaryDeep, fg: colors.textOnBrand };
    case 'secondary':
      return { bg: colors.surface, edge: colors.border, fg: h ? h.deep : colors.primaryDeep };
    case 'soft':
      return {
        bg: h ? h.soft : palette.lavender.soft,
        edge: h ? h.base : palette.lavender.base,
        fg: h ? h.deep : colors.primaryDeep,
      };
    case 'sunny':
      return { bg: palette.sunshine.base, edge: shade(palette.sunshine.base), fg: colors.text };
    case 'ghost':
      return { bg: 'transparent', edge: 'transparent', fg: h ? h.deep : colors.primaryDeep };
  }
}

/** Darkens a hex color for the chunky 3-D bottom edge. */
function shade(hex: string, amount = 0.22): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.round(v * (1 - amount)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  hue,
  size = 'lg',
  icon: Icon,
  iconRight: IconRight,
  disabled,
  fullWidth,
  accessibilityHint,
  style,
  sound = true,
}: ButtonProps) {
  const c = scheme(variant, hue);
  const height = size === 'lg' ? 58 : touchTarget;
  const edge = variant === 'ghost' ? 0 : 4;
  return (
    <Bouncy
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        if (sound) playSound('tap');
        haptic('tap');
        onPress();
      }}
      style={[fullWidth && { alignSelf: 'stretch' }, { opacity: disabled ? 0.5 : 1 }, style]}>
      {({ pressed }) => (
        <View
          style={[
            styles.base,
            {
              minHeight: height,
              backgroundColor: c.bg,
              borderColor: c.edge,
              borderBottomWidth: pressed ? edge / 2 : edge,
              borderWidth: variant === 'secondary' ? 2 : variant === 'ghost' ? 0 : 0,
              paddingHorizontal: size === 'lg' ? 24 : 18,
              transform: [{ translateY: pressed && !disabled ? edge / 2 : 0 }],
            },
            variant === 'secondary' && { borderBottomWidth: pressed ? 2 : 4 },
          ]}>
          {Icon ? <Icon size={size === 'lg' ? 22 : 20} color={c.fg} strokeWidth={2.5} /> : null}
          <AppText
            variant="subheading"
            color={c.fg}
            style={{ fontFamily: fonts.heavy, fontSize: size === 'lg' ? 18 : 16 }}
            numberOfLines={1}>
            {label}
          </AppText>
          {IconRight ? <IconRight size={size === 'lg' ? 22 : 20} color={c.fg} strokeWidth={2.5} /> : null}
        </View>
      )}
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
});
