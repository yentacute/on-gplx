// Web: load Noto Sans through @font-face and apply it to all text, then pin the
// Tailwind text sizes so they match the native app (same scale as fontSize in tailwind.config.js).

// Latin + Vietnamese subsets of Noto Sans as woff2 (about 50 KB each, against 630 KB for the full TTF).
// Made with: pyftsubset NotoSans_<weight>.ttf --flavor=woff2 --unicodes=U+0000-024F,U+0300-036F,U+1E00-1EFF,U+2000-22FF,U+25A0-25FF
const FONT_WEIGHTS = [400, 500, 600, 700];

const TEXT_SIZES: Record<string, [fontSize: number, lineHeight: number]> = {
  'text-2xs': [12, 16],
  'text-xs': [13, 18],
  'text-sm': [15, 22],
  'text-base': [17, 24],
  'text-lg': [19, 26],
  'text-xl': [21, 28],
  'text-2xl': [24, 30],
  'text-3xl': [28, 34],
};

const addStyle = (css: string) => {
  // Static rendering runs this module in Node, where there is no document.
  if (typeof document === 'undefined') return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
};

const fontFaces = FONT_WEIGHTS.map(
  (weight) =>
    `@font-face{font-family:"Noto Sans";font-weight:${weight};font-display:swap;src:url("/fonts/noto-sans-${weight}.woff2") format("woff2");}`,
).join('');

// Icon fonts must keep their own family.
addStyle(
  `${fontFaces}body,body *:not([style*="ionicons" i]):not([style*="anticon" i]):not([style*="antfont" i]){font-family:"Noto Sans",system-ui,sans-serif !important;}`,
);

addStyle(
  Object.entries(TEXT_SIZES)
    .map(
      ([cls, [size, lineHeight]]) =>
        `.${cls}{font-size:${size}px !important;}.${cls}:not([class*="leading-"]){line-height:${lineHeight}px !important;}`,
    )
    .join(''),
);
