import { Text, type TextProps } from 'react-native';
import { familyForClass } from '@/theme/font';

/** A `text-*` class that sets a color rather than a size or alignment. */
const HAS_COLOR = /\btext-(?!(?:2xs|xs|sm|base|lg|xl|2xl|3xl|center|left|right|justify)\b)[a-z]/;

/**
 * App text. Picks the Be Vietnam Pro file that matches the weight class (`font-semibold` → 600), because
 * Android and iOS cannot derive weights from one custom family. Without a color class it uses the design's ink.
 */
export const Txt = ({ className = '', style, ...rest }: TextProps & { className?: string }) => (
  <Text
    {...rest}
    className={HAS_COLOR.test(className) ? className : `text-ink ${className}`}
    style={[{ fontFamily: familyForClass(className) }, style]}
  />
);
