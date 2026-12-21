import { Platform } from 'react-native';

/** Noto Sans family names registered by useFonts in app/_layout.tsx. */
export const FONT = {
  regular: 'NotoSans_400Regular',
  medium: 'NotoSans_500Medium',
  semibold: 'NotoSans_600SemiBold',
  bold: 'NotoSans_700Bold',
} as const;

const FAMILY_BY_WEIGHT: Record<string, string> = {
  normal: FONT.regular,
  100: FONT.regular,
  200: FONT.regular,
  300: FONT.regular,
  400: FONT.regular,
  500: FONT.medium,
  600: FONT.semibold,
  700: FONT.bold,
  bold: FONT.bold,
  800: FONT.bold,
  900: FONT.bold,
};

const SYSTEM_FAMILY = /^(system|system-ui|sans-serif|-apple-system|roboto|segoe ui|helvetica)/i;

/** True when the font family is unset or a system font, i.e. safe to swap for the app font. */
export const isReplaceableFamily = (family: unknown) =>
  family === undefined || (typeof family === 'string' && SYSTEM_FAMILY.test(family));

/** The app font ships one file per weight, so pick the family that matches `fontWeight`. */
export const fontFamilyFor = (weight: unknown) => FAMILY_BY_WEIGHT[String(weight ?? 'normal')] ?? FONT.regular;

type Weight = '400' | '500' | '600' | '700';

/**
 * Font style for text drawn outside NativeWind's JSX (navigation headers and tab labels). On native each
 * weight is its own family; on web setup.web.ts already sets the family, so only the weight matters.
 */
export const appFont = (weight: Weight) =>
  Platform.OS === 'web'
    ? { fontFamily: '"Noto Sans", system-ui, sans-serif', fontWeight: weight }
    : { fontFamily: fontFamilyFor(weight), fontWeight: 'normal' as const };
