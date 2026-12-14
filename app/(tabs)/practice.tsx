import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useQuestions } from '@/api/queries';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { TIP_SECTIONS } from '@/data/tips';
import { TOPIC_META } from '@/data/topics';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { useSettings } from '@/store/settings';
import type { QuizMode } from '@/types';

const countLabel = (count?: number) => (count === undefined ? undefined : `${count} câu`);

type Mode = {
  title: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  color: string;
  badge?: string;
  onPress: () => void;
};

/** One practice mode as a grid tile: tinted icon and count on top, title and one line below. */
const ModeTile = ({ mode, wide }: { mode: Mode; wide: boolean }) => (
  <View className={(wide ? 'w-full' : 'w-1/2') + ' p-1.5'}>
    <Pressable onPress={mode.onPress} accessibilityLabel={mode.title} className="active:opacity-80">
      <View className="h-full gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <View className="flex-row items-start justify-between">
          <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: `${mode.color}1a` }}>
            <Ionicons name={mode.icon} size={24} color={mode.color} />
          </View>
          {mode.badge ? (
            <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: `${mode.color}1a` }}>
              <Text className="text-xs font-bold" style={{ color: mode.color }}>
                {mode.badge}
              </Text>
            </View>
          ) : null}
        </View>
        <View className="gap-0.5">
          <Text className="text-base font-semibold text-slate-900" numberOfLines={1}>
            {mode.title}
          </Text>
          <Text className="text-xs text-slate-500" numberOfLines={2}>
            {mode.description}
          </Text>
        </View>
      </View>
    </Pressable>
  </View>
);

const PracticeScreen = () => {
  const router = useRouter();
  const { data: questions } = useQuestions();
  const wrongCount = useSettings((s) => s.wrongIds.length);
  const startQuiz = (mode: QuizMode) => router.push({ pathname: '/quiz', params: { mode } });

  const modes: Mode[] = [
    { title: 'Tất cả câu hỏi', description: 'Làm theo thứ tự, có đáp án', icon: 'library', color: '#2563eb', badge: countLabel(questions?.length), onPress: () => startQuiz('practice') },
    { title: 'Câu điểm liệt', description: 'Sai 1 câu là trượt', icon: 'alert-circle', color: '#dc2626', badge: countLabel(questions?.filter((q) => q.isCritical).length), onPress: () => startQuiz('critical') },
    { title: 'Câu đã sai', description: 'Làm lại các câu từng sai', icon: 'refresh-circle', color: '#ea580c', badge: countLabel(wrongCount), onPress: () => startQuiz('wrong') },
    { title: 'Theo chương', description: 'Luật, biển báo, sa hình', icon: 'layers', color: '#0891b2', badge: `${TOPIC_META.length} chương`, onPress: () => router.push('/topics') },
    { title: 'Mẹo ghi nhớ', description: 'Nhớ nhanh theo nhóm', icon: 'bulb', color: '#d97706', badge: `${TIP_SECTIONS.length} nhóm`, onPress: () => router.push('/tips') },
  ];

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="gap-3 p-3">
      <Text className="text-sm font-semibold uppercase tracking-wide text-slate-500">Chế độ ôn tập</Text>
      <View className="-mx-1.5 flex-row flex-wrap">
        {modes.map((m, i) => (
          <ModeTile key={m.title} mode={m} wide={i === 0} />
        ))}
      </View>
      <WebOnly>
        <Text className="mt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Tra cứu đáp án</Text>
        <LinkChips
          links={[
            { name: '600 câu hỏi có đáp án', path: paths.allQuestions },
            { name: '60 câu điểm liệt', path: paths.critical },
          ]}
        />
      </WebOnly>
    </ScrollView>
  );
};

export const generateMetadata = routeMetadata('/practice');

export default PracticeScreen;
