import { type Href, Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BookOpen,
  Car,
  ChartColumn,
  ChevronRight,
  ClipboardList,
  type LucideIcon,
  RotateCcw,
  TrafficCone,
  TriangleAlert,
} from '@/components/ui/icons';
import { type ReactNode, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuestions } from '@/api/queries';
import { ClassPickerSheet } from '@/components/ClassPickerSheet';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { Card, IconBox, ProgressBar, Txt } from '@/components/ui';
import { MEMORY_TOPICS, PRACTICE_TOPICS } from '@/data/knowledge';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { LANDING_CLASSES } from '@/seo/catalog';
import { faqStructuredData, HOME_FAQ } from '@/seo/homeFaq';
import { JsonLd } from '@/seo/JsonLd';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { useSettings } from '@/store/settings';

const HERO_IMAGE = require('../../assets/images/hero-car.jpg');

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
  <Txt role="heading" aria-level={2} className="mt-2 text-lg font-semibold">
    {children}
  </Txt>
);

/** Intro and FAQ about the theory test: readable help for learners and indexable text for search. */
const HomeGuide = () => (
  <View className="gap-3">
    <JsonLd data={FAQ_JSON_LD} />
    <SectionTitle>Ôn thi lý thuyết lái xe miễn phí</SectionTitle>
    <Card className="gap-3 p-4">
      <Txt className="text-sm leading-6 text-slate-600">
        Ôn tập đủ 600 câu hỏi lý thuyết lái xe ô tô hạng B, C1, C, D1, D2, D và các hạng kéo rơ-moóc, cùng bộ 250 câu
        cho xe máy hạng A1, A và 300 câu cho hạng B1. Mỗi câu có đáp án và giải thích, đánh dấu riêng câu điểm liệt. Thi
        thử theo đúng số câu, thời gian và điểm đạt của từng hạng, xem lại câu sai và tra cứu biển báo giao thông. Miễn
        phí, không cần đăng ký.
      </Txt>
      <View className="flex-row flex-wrap gap-2">
        {GUIDE_LINKS.map((l) => (
          <Link key={l.label} href={l.href} className="rounded-full bg-primary-light px-3 py-1.5">
            <Txt className="text-sm font-medium text-primary-dark">{l.label}</Txt>
          </Link>
        ))}
      </View>
    </Card>

    <WebOnly>
      <SectionTitle>Thi thử theo hạng bằng</SectionTitle>
      <LinkChips links={LANDING_CLASSES.map((c) => ({ name: `Thi thử hạng ${c.id}`, path: paths.licenseClass(c.id) }))} />
    </WebOnly>

    <SectionTitle>Câu hỏi thường gặp</SectionTitle>
    <View className="gap-2">
      {HOME_FAQ.map(({ question, answer }) => (
        <Card key={question} className="gap-1 p-4">
          <Txt role="heading" aria-level={3} className="text-base font-semibold">
            {question}
          </Txt>
          <Txt className="text-sm leading-6 text-slate-600">{answer}</Txt>
        </Card>
      ))}
    </View>
  </View>
);

/** Logo, app name and tagline at the top of the home screen. */
const HomeHeader = () => (
  <View className="flex-row items-center gap-3 px-[18px] pb-3 pt-2">
    <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary shadow-primary">
      <Car size={24} color="#ffffff" strokeWidth={2.5} />
    </View>
    <View className="flex-1">
      <Txt role="heading" aria-level={1} className="text-2xl font-bold">
        Ôn thi GPLX
      </Txt>
      <Txt className="text-xs text-slate-500">Học đúng - Thi dễ - Đậu chắc</Txt>
    </View>
  </View>
);

/** Banner with the car picture, overlapped by the study-progress card. */
const Hero = ({ done, total }: { done: number; total: number }) => (
  <View className="px-[18px]">
    <View className="h-[200px] overflow-hidden rounded-[20px] bg-[#1e64e5]">
      <Image source={HERO_IMAGE} resizeMode="cover" className="absolute bottom-0 right-0" style={{ width: 373, height: 200 }} />
      <LinearGradient
        colors={['#1e64e5', 'rgba(30,100,229,0.9)', 'rgba(30,100,229,0)']}
        locations={[0, 0.4, 0.75]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        // LinearGradient is not a NativeWind-styled component, so it takes a style object.
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View className="gap-1 p-[18px]">
        <Txt className="text-sm text-blue-100">Chào bạn,</Txt>
        <Txt className="text-xl font-semibold text-white">{'Cùng ôn thi\nGiấy phép lái xe'}</Txt>
      </View>
    </View>
    <Card className="-mt-10 gap-2.5 px-[18px] py-4">
      <View className="flex-row items-center justify-between">
        <Txt className="text-base font-semibold">Tiến độ học tập</Txt>
        <Txt className="text-base font-semibold text-primary">{total ? Math.round((done / total) * 100) : 0}%</Txt>
      </View>
      <ProgressBar value={total ? done / total : 0} />
      <Txt className="text-sm text-slate-500">
        {done} / {total} câu đã ôn tập
      </Txt>
    </Card>
  </View>
);

type Tile = { href: Href; title: string; subtitle: string; icon: LucideIcon; color: string; bg: string };

const TileCard = ({ item }: { item: Tile }) => (
  <View className="w-1/2 p-1.5">
    <Link href={item.href} asChild>
      <Pressable accessibilityLabel={item.title} className="active:scale-[0.97]">
        <Card className="flex-row items-center gap-2.5 px-2.5 py-3">
          <IconBox icon={item.icon} color={item.color} iconSize={20} className={`h-9 w-9 rounded-xl ${item.bg}`} />
          <View className="flex-1">
            <Txt className="text-base font-semibold" numberOfLines={1}>
              {item.title}
            </Txt>
            <Txt className="text-xs text-slate-500" numberOfLines={1}>
              {item.subtitle}
            </Txt>
          </View>
        </Card>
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
      className="active:scale-[0.98]"
    >
      <Card className="flex-row items-center gap-3 px-4 py-3.5">
        <IconBox icon={Car} color="#2563eb" className="h-11 w-11 rounded-xl bg-primary-soft" />
        <View className="flex-1">
          <Txt className="text-xs text-slate-500">Hạng bằng lái đang ôn</Txt>
          <Txt className="text-base font-semibold text-primary" numberOfLines={1}>
            Hạng {licenseClass}
            {current ? <Txt className="text-sm font-normal text-slate-500"> · {current.title}</Txt> : null}
          </Txt>
        </View>
        <ChevronRight size={22} color="#2563eb" strokeWidth={2.5} />
      </Card>
    </Pressable>
  );
};

const knowledgeHref = (slug: string): Href => ({ pathname: '/kien-thuc/[slug]', params: { slug } });

const HomeScreen = () => {
  const insets = useSafeAreaInsets();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: questions } = useQuestions();
  const answeredIds = useSettings((s) => s.answeredIds);
  const total = questions?.length ?? 0;
  const answered = new Set(answeredIds);
  const done = questions?.filter((q) => answered.has(q.id)).length ?? 0;
  const criticalCount = questions?.filter((q) => q.isCritical).length ?? 0;

  const tiles: Tile[] = [
    { href: '/practice', title: 'Ôn lý thuyết', subtitle: `${total} câu hỏi`, icon: BookOpen, color: '#2563eb', bg: 'bg-primary-light' },
    { href: '/exam', title: 'Thi thử', subtitle: 'Mô phỏng đề thi', icon: ClipboardList, color: '#2563eb', bg: 'bg-primary-light' },
    {
      href: { pathname: '/quiz', params: { mode: 'critical' } },
      title: 'Điểm liệt',
      subtitle: `${criticalCount} câu`,
      icon: TriangleAlert,
      color: '#dc2626',
      bg: 'bg-red-100',
    },
    { href: '/signs', title: 'Biển báo', subtitle: 'Tra cứu nhanh', icon: TrafficCone, color: '#d97706', bg: 'bg-amber-100' },
    {
      href: { pathname: '/quiz', params: { mode: 'wrong' } },
      title: 'Câu làm sai',
      subtitle: 'Ôn tập lại',
      icon: RotateCcw,
      color: '#7c3aed',
      bg: 'bg-violet-100',
    },
    { href: '/profile', title: 'Thống kê', subtitle: 'Kết quả học tập', icon: ChartColumn, color: '#16a34a', bg: 'bg-green-100' },
  ];

  return (
    <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
      <ScrollView className="flex-1" contentContainerClassName="pb-28">
        <HomeHeader />
        <Hero done={done} total={total} />

        <View className="mt-1.5 flex-row flex-wrap px-3">
          {tiles.map((t) => (
            <TileCard key={t.title} item={t} />
          ))}
        </View>

        <View className="gap-3 px-[18px] pt-1.5">
          <ClassCard onPress={() => setPickerOpen(true)} />

          <SectionTitle>Ghi nhớ & chuyên đề khó</SectionTitle>
          <Card className="overflow-hidden">
            {[{ slug: '', short: 'Mẹo ghi nhớ', subtitle: 'Nhớ nhanh theo nhóm', href: '/tips' as Href }, ...MEMORY_TOPICS.map((t) => ({ ...t, href: knowledgeHref(t.slug) })), ...PRACTICE_TOPICS.map((t) => ({ ...t, href: knowledgeHref(t.slug) }))].map(
              (t, i) => (
                <Link key={t.short} href={t.href} asChild>
                  <Pressable className={`flex-row items-center gap-3 px-4 py-3 active:bg-slate-50 ${i ? 'border-t border-slate-100' : ''}`}>
                    <View className="flex-1">
                      <Txt className="text-base font-medium">{t.short}</Txt>
                      {'subtitle' in t && t.subtitle ? <Txt className="text-xs text-slate-500">{t.subtitle}</Txt> : null}
                    </View>
                    <ChevronRight size={18} color="#94a3b8" strokeWidth={2.5} />
                  </Pressable>
                </Link>
              ),
            )}
          </Card>

          <HomeGuide />
        </View>
      </ScrollView>
      <ClassPickerSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} />
    </View>
  );
};

export const generateMetadata = routeMetadata('/');

export default HomeScreen;
