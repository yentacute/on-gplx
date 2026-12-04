/** Font family names registered by useFonts in app/_layout.tsx (web loads the same names via @font-face). */
export const FONT = {
  regular: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  semibold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
} as const;

const FAMILY_BY_WEIGHT: Record<string, string> = {
  normal: FONT.regular,
  400: FONT.regular,
  500: FONT.medium,
  600: FONT.semibold,
  700: FONT.bold,
  bold: FONT.bold,
  800: FONT.bold,
  900: FONT.bold,
};

/** Be Vietnam Pro ships one file per weight, so pick the family that matches `fontWeight`. */
export const familyFor = (weight: unknown) => FAMILY_BY_WEIGHT[String(weight ?? 'normal')] ?? FONT.regular;

const CLASS_WEIGHT: [RegExp, string][] = [
  [/\bfont-(extrabold|black)\b/, FONT.bold],
  [/\bfont-bold\b/, FONT.bold],
  [/\bfont-semibold\b/, FONT.semibold],
  [/\bfont-medium\b/, FONT.medium],
];

/** Family for a NativeWind class list: `font-semibold` → the 600 file. */
export const familyForClass = (className = '') =>
  CLASS_WEIGHT.find(([re]) => re.test(className))?.[1] ?? FONT.regular;
