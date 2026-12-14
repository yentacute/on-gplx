import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { AppButton } from '@/components/AppButton';
import { MenuCard } from '@/components/MenuCard';
import { examRulesFor, fixedExamKey, fixedExamsFor, formatTime } from '@/lib/exam';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { LANDING_CLASSES } from '@/seo/catalog';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { useSettings } from '@/store/settings';
import type { Exam, ExamDraft, ExamReveal, ExamRules, ExamScore } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

type RevealOption = { id: ExamReveal; title: string; hint: string; icon: IconName };

const REVEAL_OPTIONS: RevealOption[] = [
  { id: 'end', title: 'Chấm điểm sau khi nộp bài', hint: 'Giống bài thi sát hạch', icon: 'flag' },
  { id: 'instant', title: 'Chấm điểm ngay khi chọn đáp án', hint: 'Xem nhanh kết quả', icon: 'flash' },
];

/** Soft lift shared with the home blocks; elevation is the Android equivalent. */
const CARD_SHADOW = {
  shadowColor: '#0f172a',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

const SectionTitle = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="mt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{children}</Text>
);

/** Small icon + value pill in the hero, e.g. "30 câu". */
const HeroFact = ({ icon, text }: { icon: IconName; text: string }) => (
  <View className="flex-row items-center gap-1 rounded-full bg-white/15 px-2.5 py-1">
    <Ionicons name={icon} size={13} color="#ffffff" />
    <Text className="text-xs font-semibold text-white">{text}</Text>
  </View>
);

type StartExamDialogProps = {
  /** Fixed exam number, or undefined for a random exam. */
  examId?: number;
  licenseClass: string;
  rules: ExamRules;
  reveal: ExamReveal;
  onRevealChange: (value: ExamReveal) => void;
  onStart: () => void;
  onCancel: () => void;
};

/** One label/value line of the exam facts table. */
const InfoRow = ({ label, value, danger = false, last = false }: { label: string; value: string; danger?: boolean; last?: boolean }) => (
  <View className={'flex-row items-center justify-between gap-3 py-3 ' + (last ? '' : 'border-b border-slate-200')}>
    <Text className={'flex-1 text-base ' + (danger ? 'text-red-700' : 'text-slate-800')}>{label}</Text>
    <Text className={'text-base font-semibold ' + (danger ? 'text-red-700' : 'text-primary')}>{value}</Text>
  </View>
);

const DialogSectionTitle = ({ children }: { children: string }) => (
  <Text className="text-sm font-medium uppercase tracking-wide text-slate-500">{children}</Text>
);

const RevealChoice = ({
  option,
  selected,
  onPress,
}: {
  option: RevealOption;
  selected: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ checked: selected }}
    className={
      'flex-row items-center gap-3 rounded-2xl px-4 py-3.5 ' +
      (selected ? 'border-2 border-blue-800 bg-white' : 'border border-slate-200 bg-white')
    }
  >
    <View className="flex-1 gap-0.5">
      <Text className="text-base font-medium text-slate-900">{option.title}</Text>
      <Text className="text-sm text-slate-500">{option.hint}</Text>
    </View>
    <Ionicons
      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
      size={26}
      color={selected ? '#1e40af' : '#94a3b8'}
    />
  </Pressable>
);

/** Asked before a new exam starts: the exam facts, then how it is graded. */
const StartExamDialog = ({
  examId,
  licenseClass,
  rules,
  reveal,
  onRevealChange,
  onStart,
  onCancel,
}: StartExamDialogProps) => (
  <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
    <Pressable
      onPress={onCancel}
      style={{
        flex: 1,
        backgroundColor: 'rgba(15,23,42,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      {/* Swallow taps inside the card so only the backdrop closes the dialog. */}
      <Pressable onPress={() => {}} className="w-full max-w-[400px] gap-4 rounded-3xl bg-slate-50 p-5">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-xl font-semibold text-slate-900">
            {examId === undefined ? `Đề ngẫu nhiên hạng ${licenseClass}` : `Đề số ${examId} hạng ${licenseClass}`}
          </Text>
          <Pressable onPress={onCancel} hitSlop={10} accessibilityLabel="Đóng">
            <Ionicons name="close" size={24} color="#64748b" />
          </Pressable>
        </View>

        <View className="gap-2">
          <DialogSectionTitle>Thông tin</DialogSectionTitle>
          <View className="rounded-2xl bg-white px-4" style={CARD_SHADOW}>
            <InfoRow label="Số lượng câu hỏi" value={`${rules.questionCount} câu`} />
            <InfoRow label="Thời gian làm bài" value={`${rules.durationSec / 60} phút`} />
            <InfoRow label="Điểm đạt tối thiểu" value={`${rules.passCount} điểm`} />
            <InfoRow label="Câu điểm liệt" value="Sai là trượt" danger last />
          </View>
        </View>

        <View className="gap-2">
          <DialogSectionTitle>Chế độ chấm điểm</DialogSectionTitle>
          {REVEAL_OPTIONS.map((option) => (
            <RevealChoice
              key={option.id}
              option={option}
              selected={option.id === reveal}
              onPress={() => onRevealChange(option.id)}
            />
          ))}
        </View>

        <AppButton label="Bắt đầu thi" icon="play" onPress={onStart} />
      </Pressable>
    </Pressable>
  </Modal>
);

type ExamStatus = { text?: string; icon?: IconName; color: string; tint: string };

const examStatus = (score?: ExamScore, draft?: ExamDraft): ExamStatus => {
  if (draft) return { text: formatTime(draft.remainingSec), icon: 'time', color: '#2563eb', tint: '#eff6ff' };
  if (!score) return { color: '#0f172a', tint: '#ffffff' };
  const text = `${score.correct}/${score.total} câu`;
  if (score.passed) return { text, icon: 'checkmark-circle', color: '#15803d', tint: '#f0fdf4' };
  return { text, icon: 'close-circle', color: '#b91c1c', tint: '#fef2f2' };
};

/** Three to a row: "Đề thi số", a large number, then the last score once taken. */
const ExamTile = ({
  exam,
  score,
  draft,
  onPress,
}: {
  exam: Exam;
  score?: ExamScore;
  draft?: ExamDraft;
  onPress: () => void;
}) => {
  const status = examStatus(score, draft);
  return (
    <View style={{ width: '33.333%', padding: 6 }}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={`Đề thi số ${exam.id}${status.text ? `, ${status.text}` : ''}`}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}
      >
        <View
          className="aspect-square items-center justify-center gap-1 rounded-2xl px-1"
          style={[CARD_SHADOW, { backgroundColor: status.tint }]}
        >
          <Text className="text-sm text-slate-600">Đề thi số</Text>
          <Text className="text-3xl font-bold text-slate-900" style={{ fontVariant: ['tabular-nums'] }}>
            {exam.id}
          </Text>
          {status.text ? (
            <View className="flex-row items-center gap-1">
              {status.icon ? <Ionicons name={status.icon} size={14} color={status.color} /> : null}
              <Text className="text-xs font-semibold" style={{ color: status.color }} numberOfLines={1}>
                {status.text}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
};

const ExamScreen = () => {
  const router = useRouter();
  const { licenseClass, examReveal, setExamReveal, examScores, examDrafts } = useSettings();
  const classRules = examRulesFor(licenseClass);
  const exams = fixedExamsFor(licenseClass);
  const scoreOf = (exam: Exam) => examScores[fixedExamKey(licenseClass, exam.id)];
  const draftOf = (exam: Exam) => examDrafts[fixedExamKey(licenseClass, exam.id)];
  // `examId: undefined` means a random exam; null means the dialog is closed.
  const [pending, setPending] = useState<{ examId?: number } | null>(null);

  const startExam = (examId?: number) =>
    router.push({
      pathname: '/quiz',
      params: examId === undefined ? { mode: 'exam' } : { mode: 'exam', examId: String(examId) },
    });

  // A saved draft resumes straight away; a new exam first asks how to show answers.
  const openExam = (examId?: number) => {
    const exam = examId === undefined ? undefined : exams.find((e) => e.id === examId);
    if (exam && draftOf(exam)) startExam(examId);
    else setPending({ examId });
  };

  const passedCount = exams.filter((e) => scoreOf(e)?.passed).length;
  // Resume a saved exam first, otherwise suggest the first one not passed yet.
  const nextExam = exams.find((e) => draftOf(e)) ?? exams.find((e) => !scoreOf(e)?.passed) ?? exams[0];
  const hasDraft = nextExam ? Boolean(draftOf(nextExam)) : false;

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="gap-3 p-3">
      <View className="gap-3 rounded-2xl bg-primary p-4">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 gap-0.5">
            <Text className="text-xl font-semibold text-white">Thi thử lý thuyết</Text>
            <Text className="text-sm text-white/80">
              Hạng {licenseClass} · {exams.length} đề · sai câu điểm liệt là trượt
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-xl font-bold text-white">
              {passedCount}/{exams.length}
            </Text>
            <Text className="text-xs text-white/80">đề đã đạt</Text>
          </View>
        </View>
        <View className="h-1.5 overflow-hidden rounded-full bg-white/20">
          <View className="h-full rounded-full bg-white" style={{ width: `${(passedCount / exams.length) * 100}%` }} />
        </View>
        <View className="flex-row flex-wrap gap-2">
          <HeroFact icon="document-text" text={`${classRules.questionCount} câu`} />
          <HeroFact icon="time" text={`${classRules.durationSec / 60} phút`} />
          <HeroFact icon="checkmark-circle" text={`Đạt ${classRules.passCount}/${classRules.questionCount}`} />
        </View>
        {nextExam ? (
          <AppButton
            variant="light"
            icon="play"
            label={hasDraft ? `Tiếp tục làm · Đề số ${nextExam.id}` : `Bắt đầu thi thử · Đề số ${nextExam.id}`}
            onPress={() => openExam(nextExam.id)}
          />
        ) : null}
      </View>

      <MenuCard
        title="Đề ngẫu nhiên"
        description="Mỗi lần một đề mới"
        icon="shuffle"
        color="#7c3aed"
        badge={`${classRules.durationSec / 60} phút`}
        onPress={() => openExam()}
      />

      <SectionTitle>Danh sách đề thi</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, marginVertical: -6 }}>
        {exams.map((exam) => (
          <ExamTile
            key={exam.id}
            exam={exam}
            score={scoreOf(exam)}
            draft={draftOf(exam)}
            onPress={() => openExam(exam.id)}
          />
        ))}
      </View>

      <WebOnly>
        <SectionTitle>Thông tin thi theo hạng</SectionTitle>
        <LinkChips links={LANDING_CLASSES.map((c) => ({ name: `Hạng ${c.id}`, path: paths.licenseClass(c.id) }))} />
      </WebOnly>

      {pending ? (
        <StartExamDialog
          examId={pending.examId}
          licenseClass={licenseClass}
          rules={classRules}
          reveal={examReveal}
          onRevealChange={setExamReveal}
          onCancel={() => setPending(null)}
          onStart={() => {
            setPending(null);
            startExam(pending.examId);
          }}
        />
      ) : null}
    </ScrollView>
  );
};

export const generateMetadata = routeMetadata('/exam');

export default ExamScreen;
