import { createContext, useContext } from 'react';
import { Platform, Text, type TextProps } from 'react-native';
import { familyForClass } from '@/theme/font';

/** A `text-*` class that sets a color rather than a size or alignment. */
const HAS_COLOR = /\btext-(?!(?:2xs|xs|sm|base|lg|xl|2xl|3xl|center|left|right|justify)\b)[a-z]/;

/** True inside another Txt, where text should keep inheriting the parent's color. */
const NestedText = createContext(false);

/**
 * App text. Picks the Be Vietnam Pro file that matches the weight class (`font-semibold` → 600), because
 * Android and iOS cannot derive weights from one custom family. Top-level text without a color class uses
 * the design's ink; nested text inherits its parent's color as usual.
 */
export const Txt = ({ className = '', style, ...rest }: TextProps & { className?: string }) => {
  const nested = useContext(NestedText);
  const color = nested || HAS_COLOR.test(className) ? '' : 'text-ink ';
  // Nested text with no weight class keeps the parent's family (e.g. a plain word inside a bold line).
  const inheritFont = nested && !/\bfont-(normal|medium|semibold|bold|extrabold|black)\b/.test(className);
  return (
    <NestedText.Provider value>
      <Text
        {...rest}
        className={color + className}
        style={[
          inheritFont ? null : { fontFamily: familyForClass(className) },
          // The weight is already in the family name. On Android a fontWeight on top of it makes the system
          // fake-bold the glyphs again, which looks smeared.
          Platform.OS === 'android' && !inheritFont ? { fontWeight: 'normal' } : null,
          style,
        ]}
      />
    </NestedText.Provider>
  );
};
