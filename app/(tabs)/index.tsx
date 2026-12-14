import { Ionicons } from '@expo/vector-icons';
import { type Href, Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentProps, type ReactNode, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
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

const HERO_IMAGE = require('../../assets/images/hero-car.jpg');

/** Logo, app name and tagline at the top of the home screen. */
const HomeHeader = () => {
  const { data: questions } = useQuestions();
  return (
    <View className="flex-row items-center gap-3 px-4 pb-5 pt-5">
      <View className="h-12 w-12 items-center justify-center rounded-xl bg-primary shadow-sm shadow-primary/40">
        <Ionicons name="car-sport" size={26} color="#ffffff" />
      </View>
      <View className="flex-1">
        <Text role="heading" aria-level={1} className="text-2xl font-bold text-slate-900">
          Ôn thi GPLX
        </Text>
        <Text className="mt-0.5 text-xs text-slate-500">
          {questions?.length ?? 600} câu hỏi · Học đúng - Thi dễ - Đậu chắc
        </Text>
      </View>
    </View>
  );
};

/** Banner with the car picture, overlapped by the study-progress card. */
const Hero = () => {
  const { data: questions } = useQuestions();
  const answeredIds = useSettings((s) => s.answeredIds);
  const total = questions?.length ?? 0;
  const answered = new Set(answeredIds);
  const done = questions?.filter((q) => answered.has(q.id)).length ?? 0;
  const ratio = total ? done / total : 0;
  return (
    <View className="px-4">
      <View className="h-[200px] overflow-hidden rounded-[20px] bg-[#1e64e5]">
        {/* Size as a style: width/height classes are not applied to Image on web. */}
        <Image source={HERO_IMAGE} resizeMode="cover" style={{ position: 'absolute', right: 0, bottom: 0, width: 373, height: 200 }} />
        <LinearGradient
          colors={['#1e64e5', 'rgba(30,100,229,0.9)', 'rgba(30,100,229,0)']}
          locations={[0, 0.4, 0.75]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <View className="gap-1 p-[18px]">
          <Text className="text-sm text-blue-100">Chào bạn,</Text>
          <Text className="text-xl font-semibold leading-7 text-white">{'Cùng ôn thi\nGiấy phép lái xe'}</Text>
        </View>
      </View>
      {/* Tapping the card resumes practice at the first question not yet answered. */}
      <Link href={{ pathname: '/quiz', params: { mode: 'practice', resume: '1' } }} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tiến độ học tập, ôn tiếp câu hỏi"
          className="-mt-10 gap-2.5 rounded-2xl bg-white px-[18px] py-4 shadow-sm shadow-slate-900/10 active:opacity-80"
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-slate-900">Tiến độ học tập</Text>
            <View className="flex-row items-center gap-1">
              <Text className="text-base font-semibold text-primary">{Math.round(ratio * 100)}%</Text>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </View>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-slate-200">
            <View className="h-full rounded-full bg-primary" style={{ width: `${Math.round(ratio * 100)}%` }} />
          </View>
          <Text className="text-sm text-slate-500">
            {done} / {total} câu đã ôn tập
          </Text>
        </Pressable>
      </Link>
    </View>
  );
};

type Shortcut = { href: Href; title: string; subtitle: string; icon: IconName; color: string; badge?: number };

/** Two-column tile: tinted icon, title and one line under it. */
const ShortcutTile = ({ item }: { item: Shortcut }) => (
  <View className="w-1/2 p-1.5">
    <Link href={item.href} asChild>
      <Pressable accessibilityLabel={item.title} className="active:opacity-80">
        <View className="flex-row items-center gap-2.5 rounded-2xl bg-white px-2.5 py-3 shadow-sm shadow-slate-900/10">
          <View className="h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${item.color}1a` }}>
            <Ionicons name={item.icon} size={22} color={item.color} />
            {item.badge ? (
              <View
                className="absolute -right-1.5 -top-1.5 min-w-[20px] items-center rounded-full border-2 border-white px-1"
                style={{ backgroundColor: item.color }}
              >
                <Text className="text-2xs font-bold text-white">{item.badge > 99 ? '99+' : item.badge}</Text>
              </View>
            ) : null}
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold text-slate-900" numberOfLines={1}>
              {item.title}
            </Text>
            <Text className="text-xs text-slate-500" numberOfLines={1}>
              {item.subtitle}
            </Text>
          </View>
        </View>
      </Pressable>
    </Link>
  </View>
);

/** Current license class; opens the class picker. */
const ClassCard = ({ onPress }: { onPress: () => void }) => {
  const licenseClass = useSettings((s) => s.licenseClass);
  const current = LICENSE_CLASSES.find((c) => c.id === licenseClass);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Hạng ${licenseClass}, đổi hạng bằng`}
      className="active:opacity-80"
    >
      <View className="flex-row items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-sm shadow-slate-900/10">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
          <Ionicons name="car-sport-outline" size={24} color="#2563eb" />
        </View>
        <View className="flex-1">
          <Text className="text-xs text-slate-500">Hạng bằng lái đang ôn</Text>
          <Text className="text-base font-semibold text-primary" numberOfLines={1}>
            Hạng {licenseClass}
            {current ? <Text className="text-sm font-normal text-slate-500"> · {current.title}</Text> : null}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#2563eb" />
      </View>
    </Pressable>
  );
};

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
  const insets = useSafeAreaInsets();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: questions } = useQuestions();
  const wrongCount = useSettings((s) => s.wrongIds.length);

  const shortcuts: Shortcut[] = [
    { href: { pathname: '/quiz', params: { mode: 'practice', resume: '1' } }, title: 'Ôn lý thuyết', subtitle: `${questions?.length ?? 600} câu hỏi`, icon: 'book-outline', color: '#2563eb' },
    { href: '/exam', title: 'Thi thử', subtitle: 'Mô phỏng đề thi', icon: 'clipboard-outline', color: '#2563eb' },
    { href: { pathname: '/quiz', params: { mode: 'critical' } }, title: 'Điểm liệt', subtitle: `${questions?.filter((q) => q.isCritical).length ?? 60} câu`, icon: 'warning-outline', color: '#dc2626' },
    { href: '/signs', title: 'Biển báo', subtitle: 'Tra cứu nhanh', icon: 'trail-sign-outline', color: '#d97706' },
    { href: { pathname: '/quiz', params: { mode: 'wrong' } }, title: 'Câu làm sai', subtitle: 'Ôn tập lại', icon: 'refresh', color: '#7c3aed', badge: wrongCount },
    { href: '/topics', title: 'Theo chương', subtitle: 'Luật, biển báo…', icon: 'layers-outline', color: '#16a34a' },
  ];

  return (
    <View className="flex-1 bg-slate-50" style={{ paddingTop: insets.top }}>
      <ScrollView className="flex-1" contentContainerClassName="pb-4">
        <HomeHeader />
        <Hero />

        <View className="mt-1.5 flex-row flex-wrap px-2.5">
          {shortcuts.map((s) => (
            <ShortcutTile key={s.title} item={s} />
          ))}
        </View>

        <View className="gap-3 px-4 pt-1.5">
          <ClassCard onPress={() => setPickerOpen(true)} />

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
