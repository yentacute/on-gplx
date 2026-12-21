// Native: every <Text> gets the app font (Noto Sans, loaded with useFonts in app/_layout.tsx) by weight,
// so screens only set fontWeight / font-* classes. Web does the same with CSS in setup.web.ts.
//
// NativeWind's JSX runtime swaps each component for the one registered in css-interop's component map.
// We register Text -> AppText there, so className still works and the font is added after styles resolve.
// Text from third-party code that skips NativeWind's JSX (navigation headers, antd) is not covered:
// navigation gets the font through its theme in app/_layout.tsx.
import { type ComponentProps, createContext, createElement, useContext } from 'react';
import { StyleSheet, Text } from 'react-native';
import { cssInterop } from 'nativewind';
// Register css-interop's own components first, or its later Text registration would replace ours.
import 'react-native-css-interop/dist/runtime/components';
// The map is not in the package's public entry; the package has no "exports" field, so this path resolves.
import { interopComponents } from 'react-native-css-interop/dist/runtime/native/api';
import { FONT, fontFamilyFor, isReplaceableFamily } from './font';

type TextProps = ComponentProps<typeof Text>;

const APP_FAMILIES = new Set<unknown>(Object.values(FONT));

/** True inside another Text, where text with no font or weight of its own should inherit the parent's. */
const InsideText = createContext(false);

// Each weight is its own family, so fontWeight is reset: on Android an extra weight on a single-weight
// family can be synthesized on top of it.
const withAppFont = (style: TextProps['style'], nested: boolean): TextProps['style'] => {
  const { fontFamily, fontWeight } = StyleSheet.flatten(style) ?? {};
  if (APP_FAMILIES.has(fontFamily)) return fontWeight === undefined ? style : [style, { fontWeight: 'normal' }];
  if (!isReplaceableFamily(fontFamily)) return style;
  if (nested && fontFamily === undefined && fontWeight === undefined) return style;
  return [style, { fontFamily: fontFamilyFor(fontWeight), fontWeight: 'normal' }];
};

const AppText = (props: TextProps) => {
  const nested = useContext(InsideText);
  // NativeWind's babel plugin turns this createElement into its own, which would swap Text for AppText
  // again and recurse until the JS thread crashes. cssInterop: false makes it render the real Text.
  const textProps = { ...props, style: withAppFont(props.style, nested), cssInterop: false };
  const text = createElement(Text, textProps);
  return nested ? text : createElement(InsideText.Provider, { value: true }, text);
};

interopComponents.set(Text, cssInterop(AppText, { className: 'style' }));
