import { Platform, type ViewStyle } from 'react-native';

/**
 * Thinkle design tokens.
 * Every hue has three steps:
 *  - `base`  the brand pastel (decoration, illustrations, progress fills)
 *  - `soft`  a very light tint for card backgrounds
 *  - `deep`  a darker shade that passes WCAG AA for text/icons on light surfaces
 */
export const palette = {
  lavender: { base: '#A78BFA', soft: '#F2EDFF', deep: '#6D28D9' },
  sky: { base: '#60A5FA', soft: '#E7F1FF', deep: '#1D4ED8' },
  mint: { base: '#6EE7B7', soft: '#E2FAF0', deep: '#047857' },
  sunshine: { base: '#FCD34D', soft: '#FFF6D6', deep: '#92400E' },
  coral: { base: '#FB7185', soft: '#FFE9ED', deep: '#BE123C' },
  peach: { base: '#FDBA74', soft: '#FFF1E3', deep: '#C2410C' },
  grape: { base: '#C084FC', soft: '#F8EDFF', deep: '#7E22CE' },
} as const;

export type Hue = keyof typeof palette;

export const colors = {
  background: '#FFFDF8',
  surface: '#FFFFFF',
  surfaceMuted: '#F6F3EC',
  border: '#ECE7DD',
  text: '#303047',
  textMuted: '#62627A',
  textOnBrand: '#FFFFFF',
  primary: '#7C5CF5',
  primaryPressed: '#6646E0',
  primaryDeep: '#5B3CD6',
  success: '#0F9D6B',
  successSoft: '#DDF8EC',
  gentle: '#C2410C',
  gentleSoft: '#FFEDE0',
  stage: '#2D2B4A',
  stageSoft: '#3A3860',
  overlay: 'rgba(28, 26, 48, 0.55)',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const fonts = {
  regular: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const typeScale = {
  display: { fontSize: 34, lineHeight: 40, fontFamily: fonts.black },
  title: { fontSize: 26, lineHeight: 32, fontFamily: fonts.black },
  heading: { fontSize: 20, lineHeight: 26, fontFamily: fonts.heavy },
  subheading: { fontSize: 17, lineHeight: 23, fontFamily: fonts.bold },
  body: { fontSize: 16, lineHeight: 23, fontFamily: fonts.regular },
  label: { fontSize: 14, lineHeight: 19, fontFamily: fonts.bold },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fonts.regular },
} as const;

export type TypeVariant = keyof typeof typeScale;

function shadow(elevation: number, opacity: number, radiusPx: number, y: number): ViewStyle {
  return Platform.select<ViewStyle>({
    web: { boxShadow: `0px ${y}px ${radiusPx}px rgba(64, 52, 120, ${opacity})` } as ViewStyle,
    default: {
      shadowColor: '#403478',
      shadowOpacity: opacity,
      shadowRadius: radiusPx,
      shadowOffset: { width: 0, height: y },
      elevation,
    },
  }) as ViewStyle;
}

export const shadows = {
  soft: shadow(2, 0.08, 12, 4),
  card: shadow(4, 0.12, 18, 8),
  raised: shadow(8, 0.18, 24, 12),
} as const;

/** Minimum touch target (Apple HIG 44pt / Material 48dp). */
export const touchTarget = 48;
export const maxContentWidth = 560;

/** Space reserved at the bottom of tab screens for the floating tab bar. */
export const tabBarSpace = 96;
