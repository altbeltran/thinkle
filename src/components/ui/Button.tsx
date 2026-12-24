import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { shade } from '@/theme/shade';
import { colors, fonts, palette, touchTarget, type Hue } from '@/theme/tokens';
import { AppText } from './AppText';
import { Chunky } from './Chunky';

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
  const lg = size === 'lg';
  const ghost = variant === 'ghost';
  return (
    <Chunky
      color={c.bg}
      edge={c.edge}
      outline={variant === 'secondary' ? colors.border : undefined}
      depth={ghost ? 0 : lg ? 6 : 4}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      sound={sound}
      onPress={onPress}
      style={[fullWidth && { alignSelf: 'stretch' }, disabled && { opacity: 0.5 }, style]}
      faceStyle={[styles.base, { minHeight: lg ? 54 : touchTarget - 4, paddingHorizontal: lg ? 20 : 16 }]}>
      {Icon ? <Icon size={lg ? 22 : 20} color={c.fg} strokeWidth={2.5} /> : null}
      <AppText
        variant="subheading"
        color={c.fg}
        style={{ fontFamily: fonts.heavy, fontSize: lg ? 18 : 16, flexShrink: 1 }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}>
        {label}
      </AppText>
      {IconRight ? <IconRight size={lg ? 22 : 20} color={c.fg} strokeWidth={2.5} /> : null}
    </Chunky>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
});
