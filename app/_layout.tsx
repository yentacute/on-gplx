import '@/theme/setup';
import '../global.css';
import { Provider as AntdProvider } from '@ant-design/react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  NotoSans_400Regular,
  NotoSans_500Medium,
  NotoSans_600SemiBold,
  NotoSans_700Bold,
} from '@expo-google-fonts/noto-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HeaderBackButton } from '@/components/HeaderBackButton';
import { PlainHeaderTitle } from '@/components/seo/ContentPage';
import { StartupScreen } from '@/components/StartupScreen';
import { useTrackPageViews } from '@/hooks/useTrackPageViews';
import { RouteSeo } from '@/seo/RouteSeo';
import { contentHeaderTitle } from '@/seo/slugs';
import { FONT, appFont } from '@/theme/font';
import { WEB_COLUMN } from '@/theme/layout';

SplashScreen.preventAutoHideAsync();

// Web gets Noto Sans as small woff2 files from @font-face (theme/setup.web.ts), so only the icon
// font is registered there; that keeps the full TTFs out of every page's preload list.
const FONTS = {
  ...(Platform.OS === 'web'
    ? {}
    : {
        [FONT.regular]: NotoSans_400Regular,
        [FONT.medium]: NotoSans_500Medium,
        [FONT.semibold]: NotoSans_600SemiBold,
        [FONT.bold]: NotoSans_700Bold,
      }),
  // Registered here so static web pages render icon glyphs, matching the client.
  ...Ionicons.font,
};

const backButton = () => <HeaderBackButton />;

/** Page background behind every screen, so wide web layouts show the same slate-50 at the sides. */
const THEME = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: '#f8fafc' },
  fonts: { regular: appFont('400'), medium: appFont('500'), bold: appFont('600'), heavy: appFont('700') },
};

/** Shared look for stack headers, matching the tab headers: centered 17px semibold title. */
const STACK_SCREEN_OPTIONS = {
  headerTitleAlign: 'center' as const,
  headerTitleStyle: { fontSize: 18, ...appFont('600'), color: '#0f172a' },
  contentStyle: WEB_COLUMN,
};

/** Indexable content pages. Each sets its own header title. */
const CONTENT_SCREENS = ['cau-hoi/[id]', 'bien-bao/[id]', 'chuong/[slug]', 'thi-thu/[slug]', 'cau-diem-liet', '600-cau-hoi', 'kien-thuc/[slug]'];

// Head tags only render inside a focused screen, so each screen gets them here.
const withRouteSeo = ({ children }: { children: ReactNode }) => (
  <>
    <RouteSeo />
    {children}
  </>
);

const RootLayout = () => {
  const [fontsLoaded, fontError] = useFonts(FONTS);
  // Carry on with system fonts if the app font fails to load. On web, it comes from @font-face
  // (theme/setup.web.ts), so render straight away: the static HTML is the full page and the
  // first client render must match it for hydration.
  const ready = Platform.OS === 'web' || fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );

  useTrackPageViews();

  if (!ready) return <StartupScreen />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AntdProvider>
            <StatusBar style="dark" />
            <ThemeProvider value={THEME}>
            <Stack screenLayout={withRouteSeo} screenOptions={STACK_SCREEN_OPTIONS}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="quiz" options={{ title: 'Làm bài', headerLeft: backButton }} />
              <Stack.Screen name="tips" options={{ title: 'Mẹo ghi nhớ', headerLeft: backButton }} />
              <Stack.Screen name="topics" options={{ title: 'Ôn theo danh mục', headerLeft: backButton }} />
              {CONTENT_SCREENS.map((name) => (
                <Stack.Screen
                  key={name}
                  name={name}
                  options={({ route }) => ({
                    headerLeft: backButton,
                    headerTitle: () => (
                      <PlainHeaderTitle text={contentHeaderTitle(name, route.params as Record<string, unknown>)} />
                    ),
                  })}
                />
              ))}
            </Stack>
            </ThemeProvider>
          </AntdProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
