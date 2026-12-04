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
import { COLORS } from '@/theme/colors';
import type { Exam, ExamDraft, ExamReveal, ExamRules, ExamScore } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

type RevealOption = { id: ExamReveal; title: string; hint: string; icon: IconName };

const REVEAL_OPTIONS: RevealOption[] = [
  { id: 'instant', title: 'Sau mỗi câu', hint: 'Biết đúng sai ngay, hợp để luyện', icon: 'flash' },
  { id: 'end', title: 'Khi nộp bài', hint: 'Xem kết quả ở cuối, như thi thật', icon: 'flag' },
];

const SectionTitle = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="mt-3 text-sm font-semibold text-slate-900">{children}</Text>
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

const DialogStat = ({ value, label }: { value: string; label: string }) => (
  <View className="flex-1 items-center gap-0.5 rounded-2xl bg-slate-50 py-2.5">
    <Text className="text-lg font-bold text-slate-900">{value}</Text>
    <Text className="text-xs text-slate-500">{label}</Text>
  </View>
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
      'flex-row items-center gap-3 rounded-2xl border-2 px-3 py-2.5 ' +
      (selected ? 'border-primary bg-primary-light' : 'border-slate-200 bg-white')
    }
  >
    <View className={'h-9 w-9 items-center justify-center rounded-full ' + (selected ? 'bg-primary' : 'bg-slate-100')}>
      <Ionicons name={option.icon} size={18} color={selected ? '#ffffff' : '#64748b'} />
    </View>
    <View className="flex-1">
      <Text className="text-base font-semibold text-slate-900">{option.title}</Text>
      <Text className="text-xs text-slate-500">{option.hint}</Text>
    </View>
    <Ionicons
      name={selected ? 'radio-button-on' : 'radio-button-off'}
      size={22}
      color={selected ? COLORS.primary : COLORS.lineStrong}
    />
  </Pressable>
);

/** Asked before a new exam starts: shows the exam structure and how answers are revealed. */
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
        padding: 20,
      }}
    >
      {/* Swallow taps inside the card so only the backdrop closes the dialog. */}
      <Pressable onPress={() => {}} className="w-full max-w-[380px] gap-4 rounded-3xl bg-white p-5">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-light">
            <Ionicons name={examId === undefined ? 'shuffle' : 'document-text'} size={24} color={COLORS.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-semibold text-slate-900">
              {examId === undefined ? 'Đề ngẫu nhiên' : `Đề số ${examId}`}
            </Text>
            <Text className="text-sm text-slate-500">Thi thử hạng {licenseClass}</Text>
          </View>
          <Pressable onPress={onCancel} hitSlop={10} accessibilityLabel="Đóng">
            <Ionicons name="close" size={22} color="#94a3b8" />
          </Pressable>
        </View>

        <View className="flex-row gap-2">
          <DialogStat value={String(rules.questionCount)} label="câu hỏi" />
          <DialogStat value={String(rules.durationSec / 60)} label="phút" />
          <DialogStat value={`${rules.passCount}/${rules.questionCount}`} label="để đạt" />
        </View>

        <View className="gap-2">
          <Text className="text-sm font-semibold text-slate-700">Cách xem đáp án</Text>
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

type TileStatus = { text: string; color: string; tint: string; border: string };

const examStatus = (score?: ExamScore, draft?: ExamDraft): TileStatus => {
  if (draft) {
    return { text: `⏱ ${formatTime(draft.remainingSec)}`, color: COLORS.primary, tint: COLORS.primarySoft, border: COLORS.primary };
  }
  if (!score) return { text: 'Chưa làm', color: COLORS.faint, tint: COLORS.surface, border: COLORS.surface };
  if (score.passed) {
    return { text: `Đạt ${score.correct}/${score.total}`, color: COLORS.success, tint: COLORS.successLight, border: '#bbf7d0' };
  }
  return { text: `Trượt ${score.correct}/${score.total}`, color: COLORS.danger, tint: COLORS.dangerLight, border: '#fecaca' };
};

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
    <View style={{ width: '25%', padding: 4 }}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={`Đề số ${exam.id}, ${status.text}`}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}
      >
        <View
          className="items-center rounded-2xl border-2 px-1 pb-2 pt-1.5"
          style={{ borderColor: status.border, backgroundColor: status.tint }}
        >
          <Text className="text-2xs font-medium text-slate-400">Đề</Text>
          <Text className="text-xl font-bold text-slate-900" style={{ fontVariant: ['tabular-nums'] }}>
            {exam.id}
          </Text>
          <Text className="text-2xs font-semibold" style={{ color: status.color }} numberOfLines={1}>
            {status.text}
          </Text>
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
    <ScrollView className="flex-1 bg-slate-100" contentContainerClassName="gap-3 p-4">
      <View className="gap-4 overflow-hidden rounded-3xl bg-primary p-4">
        <View className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
        <View className="flex-row items-end justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-sm font-medium text-white/80">Hạng {licenseClass} · {exams.length} đề</Text>
            <Text className="text-2xl font-bold text-white">Thi thử lý thuyết</Text>
          </View>
          <View className="items-end">
            <Text className="text-2xl font-bold text-white" style={{ fontVariant: ['tabular-nums'] }}>
              {passedCount}
              <Text className="text-base font-semibold text-white/70">/{exams.length}</Text>
            </Text>
            <Text className="text-xs text-white/80">đề đã đạt</Text>
          </View>
        </View>
        <View className="h-2 overflow-hidden rounded-full bg-white/20">
          <View className="h-full rounded-full bg-accent" style={{ width: `${(passedCount / exams.length) * 100}%` }} />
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
            label={hasDraft ? `Tiếp tục đề số ${nextExam.id}` : `Bắt đầu đề số ${nextExam.id}`}
            onPress={() => openExam(nextExam.id)}
          />
        ) : null}
      </View>

      <View className="flex-row items-center gap-2 rounded-xl bg-red-50 px-3 py-2">
        <Ionicons name="warning" size={16} color={COLORS.danger} />
        <Text className="flex-1 text-xs text-red-800">Sai câu điểm liệt là trượt, dù đủ điểm.</Text>
      </View>

      <MenuCard
        title="Đề ngẫu nhiên"
        description="Mỗi lần một đề mới"
        icon="shuffle"
        badge={`${classRules.durationSec / 60} phút`}
        onPress={() => openExam()}
      />

      <SectionTitle>Danh sách đề thi</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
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
