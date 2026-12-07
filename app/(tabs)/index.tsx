import { Ionicons } from '@expo/vector-icons';
import { type Href, Link, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { setStatusBarStyle } from 'expo-status-bar';
import { type ComponentProps, type ReactNode, useCallback, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuestions } from '@/api/queries';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { classHasQuestions } from '@/data';
import { MEMORY_TOPICS, PRACTICE_TOPICS } from '@/data/knowledge';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { LANDING_CLASSES } from '@/seo/catalog';
import { faqStructuredData, HOME_FAQ } from '@/seo/homeFaq';
import { JsonLd } from '@/seo/JsonLd';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { useSettings } from '@/store/settings';
import { WEB_COLUMN } from '@/theme/layout';
import type { LicenseClass, LicenseClassId } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const GUIDE_LINKS: { href: Href; label: string }[] = [
  // The answer-lookup pages are for search visitors; the app keeps its original links.
  ...(Platform.OS === 'web'
    ? [
        { href: '/600-cau-hoi' as Href, label: '600 câu hỏi có đáp án' },
        { href: '/cau-diem-liet' as Href, label: '60 câu điểm liệt' },
      ]
    : []),
  { href: '/practice', label: 'Ôn tập 600 câu' },
  { href: '/exam', label: 'Thi thử có chấm điểm' },
  { href: '/topics', label: 'Ôn theo chương' },
  { href: '/signs', label: 'Biển báo giao thông' },
  { href: '/tips', label: 'Mẹo thi lý thuyết' },
];

const FAQ_JSON_LD = JSON.stringify(faqStructuredData(HOME_FAQ));

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <Text role="heading" aria-level={2} className="mt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{children}</Text>
);

type LicenseRowProps = { item: LicenseClass; active: boolean; onPress: () => void };

/** One license class: code, name, scope on one line, and its exam structure on the right. */
const LicenseRow = ({ item, active, onPress }: LicenseRowProps) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}>
    <View
      className={
        'flex-row items-center gap-3 rounded-2xl border px-3 py-2.5 ' +
        (active ? 'border-primary bg-primary-light' : 'border-slate-200 bg-white')
      }
    >
      <View className={'h-10 w-11 items-center justify-center rounded-xl ' + (active ? 'bg-primary' : 'bg-slate-100')}>
        <Text className={'text-sm font-bold ' + (active ? 'text-white' : 'text-slate-700')}>{item.id}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-slate-900" numberOfLines={1}>
          {item.title}
        </Text>
        <Text className="text-xs text-slate-500" numberOfLines={1}>
          Từ {item.minAge} tuổi · {item.description}
        </Text>
      </View>
      <View className="items-end">
        <Text className={'text-sm font-bold ' + (active ? 'text-primary' : 'text-slate-800')}>
          {item.exam.questionCount} câu
        </Text>
        <Text className="text-xs text-slate-500">
          {item.exam.timeMinutes} phút · đạt {item.exam.passingScore}
        </Text>
      </View>
    </View>
  </Pressable>
);

/** Intro and FAQ about the theory test: readable help for learners and indexable text for search. */
const HomeGuide = () => (
  <View className="gap-3">
    <JsonLd data={FAQ_JSON_LD} />
    <SectionTitle>Ôn thi lý thuyết lái xe miễn phí</SectionTitle>
    <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-sm leading-6 text-slate-700">
        Ôn tập đủ 600 câu hỏi lý thuyết lái xe ô tô hạng B, C1, C, D1, D2, D và các hạng kéo rơ-moóc, cùng bộ 250 câu
        cho xe máy hạng A1, A và 300 câu cho hạng B1. Mỗi câu có đáp án và giải thích, đánh dấu riêng câu điểm liệt. Thi thử theo đúng số câu, thời gian và điểm đạt của từng
        hạng, xem lại câu sai và tra cứu biển báo giao thông. Miễn phí, không cần đăng ký.
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {GUIDE_LINKS.map((l) => (
          <Link
            key={l.label}
            href={l.href}
            className="rounded-full bg-primary-light px-3 py-1.5 text-sm font-medium text-primary"
          >
            {l.label}
          </Link>
        ))}
      </View>
    </View>

    <WebOnly>
      <SectionTitle>Thi thử theo hạng bằng</SectionTitle>
      <LinkChips links={LANDING_CLASSES.map((c) => ({ name: `Thi thử hạng ${c.id}`, path: paths.licenseClass(c.id) }))} />
    </WebOnly>

    <SectionTitle>Câu hỏi thường gặp</SectionTitle>
    <View className="gap-2">
      {HOME_FAQ.map(({ question, answer }) => (
        <View key={question} className="gap-1 rounded-2xl border border-slate-200 bg-white p-4">
          <Text role="heading" aria-level={3} className="text-base font-semibold text-slate-900">
            {question}
          </Text>
          <Text className="text-sm leading-6 text-slate-600">{answer}</Text>
        </View>
      ))}
    </View>
  </View>
);

const ClassPicker = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
  const { licenseClass, setLicenseClass } = useSettings();
  const insets = useSafeAreaInsets();
  const choose = (id: LicenseClassId) => {
    setLicenseClass(id);
    onClose();
  };
  const renderGroup = (title: string, classes: LicenseClass[]) => (
    <View className="gap-2">
      <SectionTitle>{title}</SectionTitle>
      {classes
        .filter((c) => classHasQuestions(c.id))
        .map((c) => (
          <LicenseRow key={c.id} item={c} active={c.id === licenseClass} onPress={() => choose(c.id)} />
        ))}
    </View>
  );
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} accessibilityLabel="Đóng" />
      <View
        className="max-h-[80%] rounded-t-3xl bg-slate-50"
        style={[{ paddingBottom: insets.bottom + 12 }, WEB_COLUMN]}
      >
        <View className="flex-row items-center justify-between px-4 pb-1 pt-4">
          <Text className="text-lg font-bold text-slate-900">Chọn hạng bằng</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Đóng">
            <Ionicons name="close" size={24} color="#64748b" />
          </Pressable>
        </View>
        <ScrollView contentContainerClassName="gap-3 px-3 pb-3">
          {renderGroup('Hạng ô tô', LICENSE_CLASSES.filter((c) => c.group === 'car'))}
          {renderGroup('Hạng mô tô', LICENSE_CLASSES.filter((c) => c.group === 'moto'))}
        </ScrollView>
      </View>
    </Modal>
  );
};

const HomeHeader = ({ onPickClass }: { onPickClass: () => void }) => {
  const insets = useSafeAreaInsets();
  const { data: questions } = useQuestions();
  const licenseClass = useSettings((s) => s.licenseClass);
  return (
    <LinearGradient
      colors={['#172554', '#1e3a8a', '#1d4ed8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ paddingTop: insets.top + 18, paddingBottom: 44, paddingHorizontal: 16 }}
    >
      <View className="flex-row items-center gap-3">
        <View className="items-center gap-1">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white">
            <Ionicons name="warning" size={34} color="#dc2626" />
          </View>
          <Text className="text-2xs font-bold tracking-[2px] text-white/90">2026</Text>
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-medium text-blue-200">{questions?.length ?? 600} câu hỏi</Text>
          <Text role="heading" aria-level={1} className="text-xl font-bold leading-7 text-white">
            Ôn thi lý thuyết GPLX
          </Text>
        </View>
        <View className="items-end gap-3">
          <Link href="/profile" asChild>
            <Pressable
              accessibilityLabel="Cài đặt"
              className="h-10 w-10 items-center justify-center rounded-full bg-white/15"
            >
              <Ionicons name="settings-outline" size={22} color="#ffffff" />
            </Pressable>
          </Link>
          <Pressable
            onPress={onPickClass}
            accessibilityRole="button"
            accessibilityLabel={`Hạng ${licenseClass}, đổi hạng bằng`}
            className="flex-row items-center gap-1 rounded-full border-2 border-amber-300 bg-amber-200 px-3 py-1.5"
          >
            <Text className="text-sm font-extrabold text-blue-950">HẠNG {licenseClass}</Text>
            <Ionicons name="chevron-down" size={16} color="#172554" />
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  );
};

type Shortcut = { href: Href; title: string; icon: IconName; color: string; badge?: number };

const ShortcutTile = ({ item }: { item: Shortcut }) => (
  <View style={{ width: '33.33%' }} className="p-1">
    <Link href={item.href} asChild>
      <Pressable accessibilityLabel={item.title} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <View className="items-center gap-2 py-2">
          <View
            className="h-16 w-16 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${item.color}17` }}
          >
            <Ionicons name={item.icon} size={32} color={item.color} />
            {item.badge ? (
              <View
                className="absolute -right-2 -top-2 min-w-[24px] items-center rounded-full border-2 border-white px-1.5"
                style={{ backgroundColor: item.color }}
              >
                <Text className="text-2xs font-bold text-white">{item.badge > 99 ? '99+' : item.badge}</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-center text-sm font-semibold text-slate-800" numberOfLines={1}>
            {item.title}
          </Text>
        </View>
      </Pressable>
    </Link>
  </View>
);

const RoundShortcut = ({ href, label, icon }: { href: Href; label: string; icon: IconName }) => (
  <View className="flex-1">
    <Link href={href} asChild>
      <Pressable accessibilityLabel={label} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <View className="w-full items-center gap-2 px-0.5">
          <View className="h-14 w-14 items-center justify-center rounded-full border border-blue-100 bg-blue-50">
            <Ionicons name={icon} size={26} color="#1d4ed8" />
          </View>
          <Text className="text-center text-xs font-semibold leading-4 text-blue-800" style={{ maxWidth: 76 }} numberOfLines={2}>
            {label}
          </Text>
        </View>
      </Pressable>
    </Link>
  </View>
);

const PracticeCard = ({ href, title, subtitle, icon }: { href: Href; title: string; subtitle: string; icon: IconName }) => (
  <Link href={href} asChild>
    <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <View className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        <View className="h-12 w-12 items-center justify-center rounded-xl bg-sky-50">
          <Ionicons name={icon} size={26} color="#0284c7" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-slate-900">{title}</Text>
          <Text className="text-sm text-slate-500">{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
      </View>
    </Pressable>
  </Link>
);

const knowledgeHref = (slug: string): Href => ({ pathname: '/kien-thuc/[slug]', params: { slug } });

const HomeScreen = () => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: questions } = useQuestions();
  const wrongCount = useSettings((s) => s.wrongIds.length);

  // Light status bar text over the dark header while this tab is on screen.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const shortcuts: Shortcut[] = [
    { href: '/practice', title: 'Ôn tập', icon: 'book', color: '#2563eb' },
    { href: '/signs', title: 'Biển báo', icon: 'warning', color: '#ea580c' },
    { href: '/exam', title: 'Thi thử', icon: 'timer', color: '#7c3aed' },
    {
      href: { pathname: '/quiz', params: { mode: 'critical' } },
      title: 'Điểm liệt',
      icon: 'alert-circle',
      color: '#dc2626',
      badge: questions?.filter((q) => q.isCritical).length,
    },
    {
      href: { pathname: '/quiz', params: { mode: 'wrong' } },
      title: 'Câu sai',
      icon: 'close-circle',
      color: '#e11d48',
      badge: wrongCount,
    },
    { href: '/topics', title: 'Theo chương', icon: 'layers', color: '#0891b2' },
  ];

  return (
    <View className="flex-1 bg-slate-50">
      <ScrollView className="flex-1" contentContainerClassName="pb-4">
        <HomeHeader onPickClass={() => setPickerOpen(true)} />

        <View className="-mt-7 gap-3 px-3">
          <View className="flex-row flex-wrap rounded-3xl bg-white p-2 shadow-sm shadow-slate-900/10">
            {shortcuts.map((s) => (
              <ShortcutTile key={s.title} item={s} />
            ))}
          </View>

          <SectionTitle>Ghi nhớ & chuyên đề khó</SectionTitle>
          <View className="flex-row gap-1 rounded-3xl border border-slate-200 bg-white px-2 py-4">
            <RoundShortcut href="/tips" label="Tổng hợp kiến thức" icon="library-outline" />
            {MEMORY_TOPICS.map((t) => (
              <RoundShortcut key={t.slug} href={knowledgeHref(t.slug)} label={t.short} icon={t.icon} />
            ))}
          </View>

          <SectionTitle>Thực hành</SectionTitle>
          {PRACTICE_TOPICS.map((t) => (
            <PracticeCard key={t.slug} href={knowledgeHref(t.slug)} title={t.short} subtitle={t.subtitle} icon={t.icon} />
          ))}

          <HomeGuide />
        </View>
      </ScrollView>
      <ClassPicker visible={pickerOpen} onClose={() => setPickerOpen(false)} />
    </View>
  );
};

export const generateMetadata = routeMetadata('/');

export default HomeScreen;
