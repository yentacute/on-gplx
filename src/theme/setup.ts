// Native: Be Vietnam Pro is loaded with useFonts in app/_layout.tsx. Web-only CSS setup lives in setup.web.ts.
// React Native has no global default font, so text picks its family through <Txt> (components/ui/Txt.tsx),
// which maps the NativeWind weight class to the matching Be Vietnam Pro file. A bare <Text> uses the system font.
export {};
