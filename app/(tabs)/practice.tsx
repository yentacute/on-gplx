import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useQuestions } from '@/api/queries';
import { MenuCard } from '@/components/MenuCard';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { TIP_SECTIONS } from '@/data/tips';
import { TOPIC_META } from '@/data/topics';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { useSettings } from '@/store/settings';
import { COLORS } from '@/theme/colors';
import type { QuizMode } from '@/types';

const countLabel = (count?: number) => (count === undefined ? undefined : `${count} câu`);

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <Text role="heading" aria-level={2} className="mt-3 text-sm font-semibold text-slate-900">
    {children}
  </Text>
);

const PracticeScreen = () => {
  const router = useRouter();
  const { data: questions } = useQuestions();
  const wrongCount = useSettings((s) => s.wrongIds.length);
  const licenseClass = useSettings((s) => s.licenseClass);
  const startQuiz = (mode: QuizMode) => router.push({ pathname: '/quiz', params: { mode } });

  return (
    <ScrollView className="flex-1 bg-slate-100" contentContainerClassName="gap-3 p-4">
      <Pressable onPress={() => startQuiz('practice')} style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}>
        <View className="gap-3 overflow-hidden rounded-3xl bg-primary p-4">
          <View className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10" />
          <View className="gap-1">
            <Text className="text-sm font-medium text-white/80">Hạng {licenseClass}</Text>
            <Text className="text-2xl font-bold text-white">Tất cả câu hỏi</Text>
            <Text className="text-sm text-white/80">
              {questions ? `${questions.length} câu, làm theo thứ tự, có đáp án và giải thích` : 'Đang tải câu hỏi…'}
            </Text>
          </View>
          <View className="flex-row items-center gap-2 self-start rounded-xl bg-white px-4 py-2.5">
            <Ionicons name="play" size={16} color={COLORS.primary} />
            <Text className="text-sm font-semibold text-primary">Bắt đầu ôn tập</Text>
          </View>
        </View>
      </Pressable>

      <SectionTitle>Luyện trọng tâm</SectionTitle>
      <MenuCard
        title="Câu điểm liệt"
        description="Sai 1 câu là trượt"
        icon="alert-circle"
        color={COLORS.danger}
        badge={countLabel(questions?.filter((q) => q.isCritical).length)}
        onPress={() => startQuiz('critical')}
      />
      <MenuCard
        title="Câu đã sai"
        description={wrongCount > 0 ? 'Làm lại các câu từng sai' : 'Chưa có câu sai nào'}
        icon="refresh-circle"
        color={COLORS.accentDark}
        badge={countLabel(wrongCount)}
        onPress={() => startQuiz('wrong')}
      />

      <SectionTitle>Học theo nhóm</SectionTitle>
      <MenuCard
        title="Theo chương"
        description="Luật, biển báo, sa hình"
        icon="layers"
        badge={`${TOPIC_META.length} chương`}
        onPress={() => router.push('/topics')}
      />
      <MenuCard
        title="Mẹo ghi nhớ"
        description="Nhớ nhanh theo nhóm"
        icon="bulb"
        badge={`${TIP_SECTIONS.length} nhóm`}
        onPress={() => router.push('/tips')}
      />
      <WebOnly>
        <SectionTitle>Tra cứu đáp án</SectionTitle>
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
