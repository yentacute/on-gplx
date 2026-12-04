import { Ionicons } from '@expo/vector-icons';
import { type Href, Link, useRouter } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useQuestions } from '@/api/queries';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { classHasQuestions } from '@/data';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { LANDING_CLASSES } from '@/seo/catalog';
import { faqStructuredData, HOME_FAQ } from '@/seo/homeFaq';
import { JsonLd } from '@/seo/JsonLd';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { useSettings } from '@/store/settings';
import { COLORS } from '@/theme/colors';
import type { LicenseClass, LicenseClassId } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const SHORTCUTS: { href: Href; title: string; hint: string; icon: IconName }[] = [
  { href: '/practice', title: 'Ôn tập', hint: 'Có đáp án', icon: 'book' },
  { href: '/exam', title: 'Thi thử', hint: 'Chấm điểm', icon: 'timer' },
  { href: '/signs', title: 'Biển báo', hint: 'Tra cứu', icon: 'warning' },
];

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
  <Text role="heading" aria-level={2} className="mt-3 text-sm font-semibold text-slate-800">{children}</Text>
);

/** One figure in the hero. All three share the same translucent tile; only a highlight changes the number's color. */
const HeroStat = ({ value, label, highlight = false }: { value: number | string; label: string; highlight?: boolean }) => (
  <View className="flex-1 gap-0.5 rounded-2xl bg-white/10 px-3 py-2.5">
    <Text className="text-2xl font-bold" style={{ color: highlight ? '#fcd34d' : '#ffffff' }}>
      {value}
    </Text>
    <Text className="text-xs font-medium text-white/75">{label}</Text>
  </View>
);

type LicenseRowProps = { item: LicenseClass; active: boolean; onPress: () => void };

/** One license class: code, name and exam structure on top, who it is for underneath (never cut off). */
const LicenseRow = ({ item, active, onPress }: LicenseRowProps) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected: active }}
    style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
  >
    <View
      className={
        'flex-row items-center gap-3 rounded-2xl border px-3 py-3 ' +
        (active ? 'border-primary bg-primary-soft' : 'border-slate-200 bg-white')
      }
    >
      <View className={'h-11 w-11 items-center justify-center rounded-xl ' + (active ? 'bg-primary' : 'bg-slate-100')}>
        <Text className={'text-sm font-bold ' + (active ? 'text-white' : 'text-slate-700')}>{item.id}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-slate-800">{item.title}</Text>
        <Text className="text-xs text-slate-500">
          Từ {item.minAge} tuổi · {item.description}
        </Text>
        <Text className={'text-xs font-semibold ' + (active ? 'text-primary' : 'text-slate-600')}>
          {item.exam.questionCount} câu · {item.exam.timeMinutes} phút · đạt {item.exam.passingScore}
        </Text>
      </View>
      {active ? (
        <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
      ) : (
        <Ionicons name="chevron-forward" size={20} color={COLORS.lineStrong} />
      )}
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
          <Text role="heading" aria-level={3} className="text-base font-semibold text-slate-800">
            {question}
          </Text>
          <Text className="text-sm leading-6 text-slate-600">{answer}</Text>
        </View>
      ))}
    </View>
  </View>
);

const HomeScreen = () => {
  const router = useRouter();
  const { data: questions } = useQuestions();
  const { licenseClass, wrongIds, setLicenseClass } = useSettings();
  const motoClasses = LICENSE_CLASSES.filter((c) => c.group === 'moto');
  const carClasses = LICENSE_CLASSES.filter((c) => c.group === 'car');

  const chooseClass = (id: LicenseClassId) => {
    setLicenseClass(id);
    router.navigate('/practice');
  };

  const renderClasses = (classes: LicenseClass[]) => {
    const open = classes.filter((c) => classHasQuestions(c.id));
    return (
      <View className="gap-2">
        {open.map((c) => (
          <LicenseRow key={c.id} item={c} active={c.id === licenseClass} onPress={() => chooseClass(c.id)} />
        ))}
      </View>
    );
  };

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="gap-3 p-4">
      <View className="gap-4 overflow-hidden rounded-3xl bg-primary p-4">
        {/* Soft circles give the flat hero some depth without another color. */}
        <View className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
        <View className="absolute -bottom-16 right-16 h-32 w-32 rounded-full bg-white/5" />
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text role="heading" aria-level={1} className="text-sm font-medium text-white/80">
              Ôn thi lý thuyết lái xe GPLX
            </Text>
            <Text className="text-3xl font-bold text-white">Hạng {licenseClass}</Text>
          </View>
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <Ionicons name="car-sport" size={26} color="#ffffff" />
          </View>
        </View>
        <View className="flex-row gap-2">
          <HeroStat value={questions?.length ?? '—'} label="Câu hỏi" />
          <HeroStat value={questions?.filter((q) => q.isCritical).length ?? '—'} label="Điểm liệt" />
          <HeroStat value={wrongIds.length} label="Câu đã sai" highlight={wrongIds.length > 0} />
        </View>
      </View>

      <View className="flex-row gap-2">
        {SHORTCUTS.map((s) => (
          <View key={s.title} style={{ flex: 1 }}>
            <Link href={s.href} asChild>
              <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
                <View className="items-center gap-2 rounded-2xl border border-slate-200 bg-white px-1 py-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary-light">
                    <Ionicons name={s.icon} size={22} color={COLORS.primary} />
                  </View>
                  <View className="items-center">
                    <Text className="text-center text-sm font-semibold text-slate-800">{s.title}</Text>
                    <Text className="text-center text-2xs text-slate-500">{s.hint}</Text>
                  </View>
                </View>
              </Pressable>
            </Link>
          </View>
        ))}
      </View>

      <SectionTitle>Hạng ô tô</SectionTitle>
      {renderClasses(carClasses)}
      <SectionTitle>Hạng mô tô</SectionTitle>
      {renderClasses(motoClasses)}

      <HomeGuide />
    </ScrollView>
  );
};

export const generateMetadata = routeMetadata('/');

export default HomeScreen;
