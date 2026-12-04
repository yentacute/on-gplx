import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowLeftRight,
  Car,
  ChevronRight,
  CircleCheck,
  FileText,
  List,
  type LucideIcon,
  ChartColumn,
  Trash2,
  User,
} from '@/components/ui/icons';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useQuestions } from '@/api/queries';
import { AppInfoCard } from '@/components/AppInfoCard';
import { ClassPickerSheet } from '@/components/ClassPickerSheet';
import { Card, IconBox, Ring, Txt } from '@/components/ui';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { useResetProgress } from '@/hooks/useResetProgress';
import { fixedExamKey, fixedExamsFor } from '@/lib/exam';
import { routeMetadata } from '@/seo/pages';
import { useSettings } from '@/store/settings';
import type { ExamHistoryEntry } from '@/types';

const HISTORY_PREVIEW = 3;

const SectionHeader = ({ title, action }: { title: string; action?: ReactNode }) => (
  <View className="mt-1 flex-row items-center justify-between">
    <Txt role="heading" aria-level={2} className="text-lg font-semibold">
      {title}
    </Txt>
    {action}
  </View>
);

type StatRowProps = { icon: LucideIcon; color: string; box: string; value: string; label: string; first?: boolean };

const StatRow = ({ icon, color, box, value, label, first }: StatRowProps) => (
  <View className={`flex-row items-center gap-2.5 py-2.5 ${first ? '' : 'border-t border-slate-100'}`}>
    <IconBox icon={icon} color={color} iconSize={16} className={`h-7 w-7 rounded-lg ${box}`} />
    <Txt className="text-sm">
      <Txt className="text-sm font-semibold">{value}</Txt> {label}
    </Txt>
  </View>
);

/** "Hôm nay", "Hôm qua", "3 ngày trước", or the date. */
const relativeDay = (time: number) => {
  const startOfDay = (t: number) => new Date(new Date(t).toDateString()).getTime();
  const days = Math.round((startOfDay(Date.now()) - startOfDay(time)) / 86_400_000);
  if (days <= 0) return 'Hôm nay';
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return new Date(time).toLocaleDateString('vi-VN');
};

const HistoryRow = ({ entry, first }: { entry: ExamHistoryEntry; first: boolean }) => (
  <View className={`flex-row items-center gap-3 px-4 py-3 ${first ? '' : 'border-t border-slate-100'}`}>
    <IconBox icon={FileText} color="#2563eb" iconSize={20} className="h-9 w-9 rounded-[10px] bg-primary-soft" />
    <View className="flex-1">
      <Txt className="text-sm font-medium">
        {entry.examId === undefined ? 'Đề ngẫu nhiên' : `Đề số ${String(entry.examId).padStart(2, '0')}`}
        <Txt className="text-xs text-slate-500"> · Hạng {entry.licenseClass}</Txt>
      </Txt>
      <Txt className="text-xs text-slate-500">{relativeDay(entry.finishedAt)}</Txt>
    </View>
    <Txt className="text-base font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
      {entry.correct}/{entry.total}
    </Txt>
    <View className={`rounded-full px-2 py-0.5 ${entry.passed ? 'bg-green-100' : 'bg-red-100'}`}>
      <Txt className={`text-xs font-medium ${entry.passed ? 'text-green-700' : 'text-red-700'}`}>
        {entry.passed ? 'Đạt' : 'Trượt'}
      </Txt>
    </View>
  </View>
);

/** Blue header with a soft wave into the page, greeting and settings. */
const ProfileHeader = () => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top }}>
      <LinearGradient
        colors={['#1d4ed8', '#2563eb', '#3b82f6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View className="h-14 items-center justify-center">
        <Txt role="heading" aria-level={1} className="text-lg font-semibold text-white">
          Cá nhân
        </Txt>
      </View>
      <View className="flex-row items-center gap-3 px-[22px] pb-16 pt-1">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-white">
          <User size={26} color="#2563eb" strokeWidth={2} />
        </View>
        <View>
          <Txt className="text-xs text-blue-100">Xin chào!</Txt>
          <Txt className="text-lg font-semibold text-white">Bạn học viên</Txt>
        </View>
      </View>
      <Svg width="100%" height={60} viewBox="0 0 390 60" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0 }}>
        <Path d="M0 34 C90 4 190 56 280 26 S370 14 390 22 V60 H0Z" fill="rgba(255,255,255,0.12)" />
        <Path d="M0 50 C110 28 230 62 390 36 V60 H0Z" fill="#f8fafc" />
      </Svg>
    </View>
  );
};

const ProfileScreen = () => {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const { data: questions = [] } = useQuestions();
  const { licenseClass, answeredIds, wrongIds, examScores, examHistory } = useSettings();
  const resetProgress = useResetProgress();
  const current = LICENSE_CLASSES.find((c) => c.id === licenseClass);

  const inClass = new Set(questions.map((q) => q.id));
  const answered = answeredIds.filter((id) => inClass.has(id));
  const wrong = new Set(wrongIds);
  const correct = answered.filter((id) => !wrong.has(id)).length;
  const accuracy = answered.length ? correct / answered.length : 0;
  const exams = fixedExamsFor(licenseClass);
  const scores = exams.map((e) => examScores[fixedExamKey(licenseClass, e.id)]);
  const passed = scores.filter((s) => s?.passed).length;
  const failed = scores.filter((s) => s && !s.passed).length;
  const history = showAll ? examHistory : examHistory.slice(0, HISTORY_PREVIEW);

  return (
    <View className="flex-1 bg-page">
      <ScrollView contentContainerClassName="pb-28">
        <ProfileHeader />
        <View className="-mt-11 gap-3 px-[18px]">
          <Card className="flex-row items-center gap-3 px-4 py-3">
            <IconBox icon={Car} color="#2563eb" className="h-11 w-11 rounded-xl bg-primary-soft" />
            <View className="flex-1">
              <Txt className="text-xs text-slate-500">Hạng bằng lái đang ôn</Txt>
              <Txt className="text-base font-semibold text-primary" numberOfLines={1}>
                Hạng {licenseClass}
                {current ? <Txt className="text-xs font-normal text-slate-500"> · {current.title}</Txt> : null}
              </Txt>
            </View>
            <Pressable
              onPress={() => setPickerOpen(true)}
              className="h-9 flex-row items-center gap-1.5 rounded-[10px] bg-primary-soft px-3 active:opacity-80"
            >
              <ArrowLeftRight size={16} color="#2563eb" strokeWidth={2.5} />
              <Txt className="text-sm font-semibold text-primary">Đổi hạng</Txt>
            </Pressable>
          </Card>

          <SectionHeader title="Thống kê học tập" />
          <Card className="flex-row items-center gap-4 px-4 py-3.5">
            <Ring value={accuracy} size={98} stroke={10} color="#16a34a" track="#dcfce7">
              <Txt className="text-xl font-bold">{Math.round(accuracy * 100)}%</Txt>
              <Txt className="text-xs text-slate-500">Tỷ lệ đúng</Txt>
            </Ring>
            <View className="flex-1 border-l border-slate-100 pl-3.5">
              <StatRow first icon={CircleCheck} color="#16a34a" box="bg-green-100" value={String(answered.length)} label="câu đã làm" />
              <StatRow icon={List} color="#2563eb" box="bg-primary-light" value={`${passed} / ${exams.length}`} label="đề đã đạt" />
              <StatRow icon={ChartColumn} color="#7c3aed" box="bg-violet-100" value={String(failed)} label="đề chưa đạt" />
            </View>
          </Card>

          <SectionHeader
            title="Lịch sử thi thử"
            action={
              examHistory.length > HISTORY_PREVIEW ? (
                <Pressable onPress={() => setShowAll((v) => !v)} className="flex-row items-center gap-0.5" hitSlop={8}>
                  <Txt className="text-xs font-medium text-primary">{showAll ? 'Thu gọn' : 'Xem tất cả'}</Txt>
                  <ChevronRight size={14} color="#2563eb" strokeWidth={2.5} />
                </Pressable>
              ) : null
            }
          />
          <Card className="overflow-hidden">
            {history.length > 0 ? (
              history.map((entry, i) => <HistoryRow key={entry.finishedAt} entry={entry} first={i === 0} />)
            ) : (
              <Pressable onPress={() => router.push('/exam')} className="flex-row items-center gap-3 px-4 py-4 active:bg-slate-50">
                <Txt className="flex-1 text-sm text-slate-500">Chưa có bài thi nào. Thử một đề ngay nhé!</Txt>
                <ChevronRight size={18} color="#2563eb" strokeWidth={2.5} />
              </Pressable>
            )}
          </Card>

          <Card className="overflow-hidden">
            <Pressable onPress={resetProgress} className="flex-row items-center gap-3 px-4 py-3.5 active:bg-red-50">
              <Trash2 size={20} color="#dc2626" strokeWidth={2} />
              <Txt className="flex-1 text-base text-red-600">Xóa tiến độ học…</Txt>
            </Pressable>
          </Card>

          <AppInfoCard />
        </View>
      </ScrollView>
      <ClassPickerSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} />
    </View>
  );
};

export const generateMetadata = routeMetadata('/profile');

export default ProfileScreen;
