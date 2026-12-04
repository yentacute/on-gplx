import { type Href, Link, useRouter } from 'expo-router';
import {
  BookOpen,
  Bookmark,
  Car,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  Lightbulb,
  List,
  type LucideIcon,
  RotateCcw,
  Target,
  TriangleAlert,
} from '@/components/ui/icons';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useQuestions } from '@/api/queries';
import { ClassPickerSheet } from '@/components/ClassPickerSheet';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { Card, IconBox, ProgressBar, Txt } from '@/components/ui';
import { chapterStyle } from '@/data/chapterStyle';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { TIP_SECTIONS } from '@/data/tips';
import { TOPIC_META } from '@/data/topics';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { useSettings } from '@/store/settings';
import type { QuizMode } from '@/types';

type PracticeView = 'chapters' | 'all';

const ModeTab = ({ icon: Icon, label, active, onPress }: { icon: LucideIcon; label: string; active: boolean; onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="tab"
    accessibilityState={{ selected: active }}
    className={`h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl ${active ? 'bg-primary shadow-primary' : ''}`}
  >
    <Icon size={20} color={active ? '#ffffff' : '#64748b'} strokeWidth={2} />
    <Txt className={`text-sm ${active ? 'font-semibold text-white' : 'font-medium text-slate-500'}`}>{label}</Txt>
  </Pressable>
);

type ChapterRowProps = { category: string; count: number; done: number; onPress: () => void };

/** One chapter: icon, short title, question count, progress bar and percent. */
const ChapterRow = ({ category, count, done, onPress }: ChapterRowProps) => {
  const style = chapterStyle(category);
  const pct = count ? done / count : 0;
  return (
    <Pressable onPress={onPress} className="active:scale-[0.98]">
      <Card className="flex-row items-center gap-3 px-3.5 py-3">
        <IconBox icon={style.icon} color={style.color} className={`h-11 w-11 rounded-xl ${style.bg}`} />
        <View className="flex-1 gap-1">
          <Txt className="text-base font-semibold" numberOfLines={2}>
            {style.short}
          </Txt>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1">
              <FileText size={14} color="#64748b" strokeWidth={2} />
              <Txt className="text-xs text-slate-500">{count} câu</Txt>
            </View>
            <Txt className="text-xs font-medium text-slate-600">{Math.round(pct * 100)}%</Txt>
          </View>
          <ProgressBar value={pct} fill={style.fill} className="h-1.5 bg-slate-100" />
        </View>
        <ChevronRight size={20} color="#64748b" strokeWidth={2} />
      </Card>
    </Pressable>
  );
};

type ModeRowProps = { icon: LucideIcon; color: string; bg: string; title: string; subtitle: string; onPress: () => void };

const ModeRow = ({ icon, color, bg, title, subtitle, onPress }: ModeRowProps) => (
  <Pressable onPress={onPress} className="active:scale-[0.98]">
    <Card className="flex-row items-center gap-3 px-3.5 py-3">
      <IconBox icon={icon} color={color} className={`h-11 w-11 rounded-xl ${bg}`} />
      <View className="flex-1">
        <Txt className="text-base font-semibold">{title}</Txt>
        <Txt className="text-xs text-slate-500">{subtitle}</Txt>
      </View>
      <ChevronRight size={20} color="#64748b" strokeWidth={2} />
    </Card>
  </Pressable>
);

const PracticeScreen = () => {
  const router = useRouter();
  const [tab, setTab] = useState<PracticeView>('chapters');
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: questions = [] } = useQuestions();
  const { licenseClass, answeredIds, wrongIds, bookmarkIds } = useSettings();
  const current = LICENSE_CLASSES.find((c) => c.id === licenseClass);
  const answered = new Set(answeredIds);
  const done = questions.filter((q) => answered.has(q.id)).length;
  const startQuiz = (mode: QuizMode) => router.push({ pathname: '/quiz', params: { mode } });

  const chapters = TOPIC_META.map((t) => {
    const inChapter = questions.filter((q) => q.category === t.id);
    return { id: t.id, count: inChapter.length, done: inChapter.filter((q) => answered.has(q.id)).length };
  }).filter((c) => c.count > 0);

  return (
    <View className="flex-1 bg-page">
      <ScrollView contentContainerClassName="gap-3 px-[18px] pb-28 pt-1">
        <Pressable onPress={() => setPickerOpen(true)} accessibilityRole="button" accessibilityLabel="Đổi hạng bằng">
          <Card className="h-12 flex-row items-center gap-3 px-4">
            <Car size={22} color="#2563eb" strokeWidth={2} />
            <Txt className="flex-1 text-base font-semibold" numberOfLines={1}>
              Hạng {licenseClass}
              {current ? ` – ${current.title}` : ''}
            </Txt>
            <ChevronDown size={20} color="#64748b" strokeWidth={2.5} />
          </Card>
        </Pressable>

        <View role="tablist" className="flex-row gap-1 rounded-2xl bg-slate-100 p-1">
          <ModeTab icon={LayoutGrid} label="Theo chuyên đề" active={tab === 'chapters'} onPress={() => setTab('chapters')} />
          <ModeTab icon={List} label="Tất cả câu hỏi" active={tab === 'all'} onPress={() => setTab('all')} />
        </View>

        <Card className="flex-row items-center gap-3 overflow-hidden bg-primary-soft px-4 py-3.5">
          <IconBox icon={Target} color="#2563eb" className="h-11 w-11 rounded-full bg-primary-light" />
          <View className="flex-1 gap-1 pr-16">
            <Txt className="text-base font-semibold">Tiến độ ôn tập</Txt>
            <View className="flex-row items-center justify-between">
              <Txt className="text-xs text-slate-500">
                Đã ôn {done}/{questions.length} câu
              </Txt>
              <Txt className="text-base font-semibold text-primary">
                {questions.length ? Math.round((done / questions.length) * 100) : 0}%
              </Txt>
            </View>
            <ProgressBar value={questions.length ? done / questions.length : 0} className="h-1.5 bg-white" />
          </View>
          <View className="absolute -right-2 -top-1 opacity-20">
            <ClipboardCheck size={72} color="#2563eb" strokeWidth={1.5} />
          </View>
        </Card>

        {tab === 'chapters'
          ? chapters.map((c) => (
              <ChapterRow
                key={c.id}
                category={c.id}
                count={c.count}
                done={c.done}
                onPress={() => router.push({ pathname: '/quiz', params: { mode: 'practice', category: c.id } })}
              />
            ))
          : [
              <ModeRow
                key="all"
                icon={BookOpen}
                color="#2563eb"
                bg="bg-primary-light"
                title="Tất cả câu hỏi"
                subtitle={`Làm theo thứ tự, có đáp án · ${questions.length} câu`}
                onPress={() => startQuiz('practice')}
              />,
              <ModeRow
                key="critical"
                icon={TriangleAlert}
                color="#dc2626"
                bg="bg-red-100"
                title="Câu điểm liệt"
                subtitle={`Sai 1 câu là trượt · ${questions.filter((q) => q.isCritical).length} câu`}
                onPress={() => startQuiz('critical')}
              />,
              <ModeRow
                key="wrong"
                icon={RotateCcw}
                color="#7c3aed"
                bg="bg-violet-100"
                title="Câu đã sai"
                subtitle={`Làm lại các câu từng sai · ${wrongIds.length} câu`}
                onPress={() => startQuiz('wrong')}
              />,
              <ModeRow
                key="bookmarks"
                icon={Bookmark}
                color="#d97706"
                bg="bg-amber-100"
                title="Câu đã đánh dấu"
                subtitle={`Các câu bạn lưu lại · ${bookmarkIds.length} câu`}
                onPress={() =>
                  bookmarkIds.length > 0
                    ? router.push({ pathname: '/quiz', params: { mode: 'practice', ids: bookmarkIds.join(',') } })
                    : undefined
                }
              />,
              <ModeRow
                key="tips"
                icon={Lightbulb}
                color="#d97706"
                bg="bg-amber-100"
                title="Mẹo ghi nhớ"
                subtitle={`Nhớ nhanh theo nhóm · ${TIP_SECTIONS.length} nhóm`}
                onPress={() => router.push('/tips' as Href)}
              />,
            ]}

        <WebOnly>
          <Txt className="mt-2 text-lg font-semibold">Tra cứu đáp án</Txt>
          <LinkChips
            links={[
              { name: '600 câu hỏi có đáp án', path: paths.allQuestions },
              { name: '60 câu điểm liệt', path: paths.critical },
              ...TOPIC_META.map((t) => ({ name: t.title, path: paths.chapter(t.id) })),
            ]}
          />
          <Link href="/topics">
            <Txt className="text-sm text-primary">Ôn theo danh mục</Txt>
          </Link>
        </WebOnly>
      </ScrollView>
      <ClassPickerSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} />
    </View>
  );
};

export const generateMetadata = routeMetadata('/practice');

export default PracticeScreen;
