import { Tabs } from 'expo-router';
import { BookOpen, ClipboardList, House, type LucideIcon, User } from '@/components/ui/icons';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderBackButton } from '@/components/HeaderBackButton';
import { Txt } from '@/components/ui';
import { FONT } from '@/theme/font';
import { WEB_COLUMN } from '@/theme/layout';

type TabConfig = {
  name: string;
  /** Tab bar label. */
  title: string;
  /** Header text. It is the page's <h1> on web, so it carries the search keywords. */
  heading: string;
  /** Hidden from the bar but still a tab screen (reached from the home tiles). */
  hidden?: boolean;
  /** The screen draws its own full-bleed header. */
  ownHeader?: boolean;
  icon?: LucideIcon;
};

const TABS: TabConfig[] = [
  { name: 'index', title: 'Trang chủ', heading: 'Trang chủ', ownHeader: true, icon: House },
  { name: 'practice', title: 'Ôn tập', heading: 'Ôn tập lý thuyết', icon: BookOpen },
  { name: 'exam', title: 'Thi thử', heading: 'Thi thử', icon: ClipboardList },
  { name: 'signs', title: 'Biển báo', heading: 'Biển báo', hidden: true },
  { name: 'profile', title: 'Cá nhân', heading: 'Cá nhân', ownHeader: true, icon: User },
];

const HeaderTitle = ({ text }: { text: string }) => (
  <Txt role="heading" aria-level={1} numberOfLines={1} className="text-lg font-semibold">
    {text}
  </Txt>
);

/** Active tab: icon on a light-blue pill. */
const TabIcon = ({ icon: Icon, focused, color }: { icon: LucideIcon; focused: boolean; color: string }) => (
  <View className={`h-8 w-[60px] items-center justify-center rounded-full ${focused ? 'bg-primary-light' : ''}`}>
    <Icon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
  </View>
);

const TabsLayout = () => {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerTitleAlign: 'center',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: '#f8fafc' },
        sceneStyle: WEB_COLUMN,
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          height: 64 + Math.max(insets.bottom, 12),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 12),
          borderTopWidth: 0,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          backgroundColor: '#ffffff',
          position: 'absolute',
          shadowColor: '#0f172a',
          shadowOpacity: 0.08,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: -6 },
          elevation: 16,
        },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 16, flexShrink: 0, marginTop: 2, fontFamily: FONT.medium },
      }}
    >
      {TABS.map(({ name, title, heading, hidden, ownHeader, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            // Hidden from the bar but still a tab route, so /signs keeps working (href: null would drop it on web).
            ...(hidden ? { tabBarButton: () => null, tabBarItemStyle: { display: 'none' as const } } : {}),
            headerShown: !ownHeader,
            headerTitle: () => <HeaderTitle text={heading} />,
            // Biển báo is opened from the home tiles, so it gets a back button.
            headerLeft: hidden ? () => <HeaderBackButton /> : undefined,
            tabBarIcon: icon
              ? ({ color, focused }) => (
                  <TabIcon icon={icon} focused={focused} color={typeof color === 'string' ? color : '#64748b'} />
                )
              : undefined,
          }}
        />
      ))}
    </Tabs>
  );
};

export default TabsLayout;
