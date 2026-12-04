import { useRouter } from 'expo-router';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Check,
  CircleCheck,
  Clock,
  FileText,
  Flag,
  type LucideIcon,
  Play,
  ShieldCheck,
  Shuffle,
  Trophy,
  X,
  Zap,
} from '@/components/ui/icons';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { Button, Card, IconBox, Ring, Txt } from '@/components/ui';
import { LICENSE_CLASSES } from '@/data/licenseClasses';
import { examRulesFor, fixedExamKey, fixedExamsFor, formatTime } from '@/lib/exam';
import { routeMetadata } from '@/seo/pages';
import { paths } from '@/seo/slugs';
import { LANDING_CLASSES } from '@/seo/catalog';
import { LinkChips } from '@/components/seo/ContentPage';
import { WebOnly } from '@/components/seo/WebOnly';
import { useSettings } from '@/store/settings';
import type { Exam, ExamDraft, ExamReveal, ExamRules, ExamScore } from '@/types';

type RevealOption = { id: ExamReveal; title: string; hint: string; icon: LucideIcon };

const REVEAL_OPTIONS: RevealOption[] = [
  { id: 'instant', title: 'Sau mỗi câu', hint: 'Biết đúng sai ngay, hợp để luyện', icon: Zap },
  { id: 'end', title: 'Khi nộp bài', hint: 'Xem kết quả ở cuối, như thi thật', icon: Flag },
];

const SectionTitle = ({ children }: { children: string }) => (
  <Txt role="heading" aria-level={2} className="mt-2 text-lg font-semibold">
    {children}
  </Txt>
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
    <Txt className="text-lg font-bold text-slate-900">{value}</Txt>
    <Txt className="text-xs text-slate-500">{label}</Txt>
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
      'flex-row items-center gap-3 rounded-2xl border-[1.5px] px-3 py-2.5 ' +
      (selected ? 'border-primary bg-primary-soft' : 'border-slate-200 bg-white')
    }
  >
    <View className={'h-9 w-9 items-center justify-center rounded-full ' + (selected ? 'bg-primary' : 'bg-slate-100')}>
      <option.icon size={18} color={selected ? '#ffffff' : '#64748b'} strokeWidth={2} />
    </View>
    <View className="flex-1">
      <Txt className="text-base font-semibold text-slate-900">{option.title}</Txt>
      <Txt className="text-xs text-slate-500">{option.hint}</Txt>
    </View>
    <View
      className={`h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${
        selected ? 'border-primary bg-primary' : 'border-slate-300'
      }`}
    >
      {selected ? <Check size={14} color="#ffffff" strokeWidth={3} /> : null}
    </View>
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
            {examId === undefined ? (
              <Shuffle size={24} color="#2563eb" strokeWidth={2} />
            ) : (
              <FileText size={24} color="#2563eb" strokeWidth={2} />
            )}
          </View>
          <View className="flex-1">
            <Txt className="text-lg font-semibold text-slate-900">
              {examId === undefined ? 'Đề ngẫu nhiên' : `Đề số ${examId}`}
            </Txt>
            <Txt className="text-sm text-slate-500">Thi thử hạng {licenseClass}</Txt>
          </View>
          <Pressable onPress={onCancel} hitSlop={10} accessibilityLabel="Đóng">
            <X size={22} color="#94a3b8" strokeWidth={2.5} />
          </Pressable>
        </View>

        <View className="flex-row gap-2">
          <DialogStat value={String(rules.questionCount)} label="câu hỏi" />
          <DialogStat value={String(rules.durationSec / 60)} label="phút" />
          <DialogStat value={`${rules.passCount}/${rules.questionCount}`} label="để đạt" />
        </View>

        <View className="gap-2">
          <Txt className="text-sm font-semibold text-slate-700">Cách xem đáp án</Txt>
          {REVEAL_OPTIONS.map((option) => (
            <RevealChoice
              key={option.id}
              option={option}
              selected={option.id === reveal}
              onPress={() => onRevealChange(option.id)}
            />
          ))}
        </View>

        <Button label="Bắt đầu thi" icon={Play} onPress={onStart} />
      </Pressable>
    </Pressable>
  </Modal>
);

type ExamFilter = 'all' | 'passed' | 'failed' | 'perfect' | 'todo';

const FILTERS: { id: ExamFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'passed', label: 'Đã đạt' },
  { id: 'failed', label: 'Chưa đạt' },
  { id: 'perfect', label: 'Đạt tối đa' },
  { id: 'todo', label: 'Chưa làm' },
];

const matchesFilter = (filter: ExamFilter, score?: ExamScore) => {
  if (filter === 'passed') return Boolean(score?.passed);
  if (filter === 'failed') return Boolean(score && !score.passed);
  if (filter === 'perfect') return Boolean(score && score.correct === score.total);
  if (filter === 'todo') return !score;
  return true;
};

type TileLook = { text: string; box: string; label: string; badge?: 'ok' | 'bad' | 'best' };

const tileLook = (score?: ExamScore, draft?: ExamDraft): TileLook => {
  if (draft) return { text: formatTime(draft.remainingSec), box: 'border-blue-200 bg-primary-soft', label: 'font-medium text-primary' };
  if (!score) return { text: 'Chưa làm', box: 'border-slate-200 bg-page', label: 'text-slate-500' };
  if (!score.passed) return { text: 'Trượt', box: 'border-red-200 bg-red-100', label: 'font-medium text-red-700', badge: 'bad' };
  const perfect = score.correct === score.total;
  return {
    text: `${score.correct}/${score.total}`,
    box: perfect ? 'border-amber-200 bg-amber-100' : 'border-green-200 bg-green-100',
    label: 'font-medium text-green-700',
    badge: perfect ? 'best' : 'ok',
  };
};

const TileBadge = ({ kind }: { kind: NonNullable<TileLook['badge']> }) => {
  if (kind === 'best') {
    return (
      <View className="absolute -right-1.5 -top-1.5 h-[22px] w-[22px] items-center justify-center rounded-full bg-white shadow-card">
        <Trophy size={14} color="#d97706" strokeWidth={2.5} />
      </View>
    );
  }
  const Icon = kind === 'ok' ? Check : X;
  return (
    <View
      className={`absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full border-2 border-white ${
        kind === 'ok' ? 'bg-success' : 'bg-danger'
      }`}
    >
      <Icon size={11} color="#ffffff" strokeWidth={3} />
    </View>
  );
};

const ExamTile = ({ exam, score, draft, onPress }: { exam: Exam; score?: ExamScore; draft?: ExamDraft; onPress: () => void }) => {
  const look = tileLook(score, draft);
  return (
    <View className="w-1/4 p-1">
      <Pressable
        onPress={onPress}
        accessibilityLabel={`Đề ${exam.id}, ${look.text}`}
        className={`h-[54px] items-center justify-center rounded-[14px] border active:scale-[0.97] ${look.box}`}
      >
        {look.badge ? <TileBadge kind={look.badge} /> : null}
        <Txt className="text-base font-semibold">Đề {String(exam.id).padStart(2, '0')}</Txt>
        <Txt className={`text-xs ${look.label}`} numberOfLines={1}>
          {look.text}
        </Txt>
      </Pressable>
    </View>
  );
};

const HERO_IMAGE = require('../../assets/images/hero-car.jpg');

const ExamScreen = () => {
  const router = useRouter();
  const { licenseClass, examReveal, setExamReveal, examScores, examDrafts } = useSettings();
  const [filter, setFilter] = useState<ExamFilter>('all');
  const current = LICENSE_CLASSES.find((c) => c.id === licenseClass);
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
  // Best score: passed first, then most correct.
  const best = exams
    .map((e) => ({ exam: e, score: scoreOf(e) }))
    .filter((x): x is { exam: Exam; score: ExamScore } => Boolean(x.score))
    .sort((a, b) => Number(b.score.passed) - Number(a.score.passed) || b.score.correct - a.score.correct)[0];
  // Resume a saved exam first, otherwise suggest the first one not passed yet.
  const nextExam = exams.find((e) => draftOf(e)) ?? exams.find((e) => !scoreOf(e)?.passed) ?? exams[0];
  const hasDraft = nextExam ? Boolean(draftOf(nextExam)) : false;
  const counts = Object.fromEntries(
    FILTERS.map((f) => [f.id, exams.filter((e) => matchesFilter(f.id, scoreOf(e))).length]),
  ) as Record<ExamFilter, number>;

  return (
    <ScrollView className="flex-1 bg-page" contentContainerClassName="gap-3 px-[18px] pb-28 pt-0.5">
      <View className="overflow-hidden rounded-[20px] bg-[#1e64e5] shadow-primary">
        <Image source={HERO_IMAGE} resizeMode="cover" className="absolute bottom-0 right-0" style={{ width: 230, height: 124 }} />
        <LinearGradient
          colors={['#1e64e5', 'rgba(30,100,229,0.9)', 'rgba(30,100,229,0.1)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <View className="gap-2 px-4 py-3.5">
          <Txt className="text-xl font-semibold text-white">
            Hạng {licenseClass}
            {current ? ` – ${current.title}` : ''}
          </Txt>
          <View className="flex-row items-center gap-2.5">
            <ShieldCheck size={16} color="#e0edff" strokeWidth={2} />
            <Txt className="text-sm text-blue-100">{classRules.questionCount} câu</Txt>
            <View className="h-3.5 w-px bg-white/40" />
            <Clock size={16} color="#e0edff" strokeWidth={2} />
            <Txt className="text-sm text-blue-100">{classRules.durationSec / 60} phút</Txt>
            <View className="h-3.5 w-px bg-white/40" />
            <Txt className="text-sm text-blue-100">
              Đạt {classRules.passCount}/{classRules.questionCount}
            </Txt>
          </View>
          <View className="flex-row items-center gap-2 self-start rounded-[10px] bg-white/90 px-2.5 py-1.5">
            <CircleCheck size={16} color="#16a34a" strokeWidth={2.5} />
            <Txt className="text-xs">Sai 1 câu điểm liệt là trượt, đủ điểm là đạt.</Txt>
          </View>
        </View>
      </View>

      <Card className="flex-row items-center gap-3.5 px-4 py-3.5">
        <View className="flex-1 flex-row items-center gap-3">
          <Ring value={exams.length ? passedCount / exams.length : 0} size={48} stroke={6} color="#2563eb" track="#dbeafe">
            <Txt className="text-xs font-semibold text-primary-dark">
              {exams.length ? Math.round((passedCount / exams.length) * 100) : 0}%
            </Txt>
          </Ring>
          <View>
            <Txt className="text-xs text-slate-500">Đã đạt</Txt>
            <Txt className="text-base font-semibold" numberOfLines={1}>
              {passedCount}/{exams.length} đề
            </Txt>
          </View>
        </View>
        <View className="h-10 w-px bg-slate-200" />
        <View className="flex-1 flex-row items-center gap-3">
          <IconBox icon={Trophy} color="#d97706" iconSize={24} className="h-12 w-12 rounded-full bg-amber-100" />
          <View className="flex-1">
            <Txt className="text-xs text-slate-500">Cao nhất</Txt>
            <Txt className="text-base font-semibold" numberOfLines={1}>
              {best ? `${best.score.correct}/${best.score.total}` : '—'}
              {best ? <Txt className="text-xs font-medium text-green-700"> · Đề {String(best.exam.id).padStart(2, '0')}</Txt> : null}
            </Txt>
          </View>
        </View>
      </Card>

      <View className="flex-row gap-2.5">
        {nextExam ? (
          <Button
            className="flex-1"
            icon={Play}
            label={hasDraft ? 'Thi tiếp' : 'Bắt đầu thi'}
            onPress={() => openExam(nextExam.id)}
          />
        ) : null}
        <Button className="flex-1" variant="soft" icon={Shuffle} label="Đề ngẫu nhiên" onPress={() => openExam()} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        role="tablist"
        className="-mx-[18px] border-b border-slate-200"
        contentContainerClassName="gap-3.5 px-[18px]"
      >
        {FILTERS.map((f) => (
          <Pressable
            key={f.id}
            role="tab"
            aria-selected={filter === f.id}
            onPress={() => setFilter(f.id)}
            className={`h-9 justify-center border-b-2 px-0.5 ${filter === f.id ? 'border-primary' : 'border-transparent'}`}
          >
            <Txt className={`text-xs ${filter === f.id ? 'font-semibold text-primary' : 'font-medium text-slate-500'}`}>
              {f.label} ({counts[f.id]})
            </Txt>
          </Pressable>
        ))}
      </ScrollView>

      <View className="-mx-1 flex-row flex-wrap pt-1">
        {exams
          .filter((exam) => matchesFilter(filter, scoreOf(exam)))
          .map((exam) => (
            <ExamTile key={exam.id} exam={exam} score={scoreOf(exam)} draft={draftOf(exam)} onPress={() => openExam(exam.id)} />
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
