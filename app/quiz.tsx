import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  FileText,
  Flag,
  Target,
  Timer,
} from '@/components/ui/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useQuestions } from '@/api/queries';
import { ExitExamDialog } from '@/components/ExitExamDialog';
import { FailEncouragement } from '@/components/FailEncouragement';
import { HintBox } from '@/components/HintBox';
import { LoadingView } from '@/components/LoadingView';
import { PassCelebration } from '@/components/PassCelebration';
import { QuestionCard } from '@/components/QuestionCard';
import { type QuizStat, QuizProgress } from '@/components/QuizProgress';
import { Button, Card, Txt } from '@/components/ui';
import { TOPIC_META } from '@/data/topics';
import { ResultSummary } from '@/components/ResultSummary';
import { examRulesFor, fixedExamKey, fixedExamsFor, formatTime, gradeExam, makeClassExam } from '@/lib/exam';
import { routeMetadata } from '@/seo/pages';
import { useSettings, useSettingsHydrated } from '@/store/settings';
import type { Question, QuizMode } from '@/types';

type Params = {
  mode?: QuizMode;
  /** Fixed exam id (exam mode). Without it, exam mode draws a random exam. */
  examId?: string;
  /** Comma-separated question ids to practice. */
  ids?: string;
  /** Category name to practice. */
  category?: string;
};

type Picked = Record<number, number>;

const SWIPE_DISTANCE = 60;

const WrongAnswers = ({ questions, picked }: { questions: Question[]; picked: Picked }) => {
  const wrong = questions.filter((q) => picked[q.id] !== q.answer);
  if (wrong.length === 0) return null;
  return (
    <View className="gap-2.5">
      <Txt className="mt-1 text-lg font-semibold">Các câu sai ({wrong.length})</Txt>
      {wrong.map((q) => {
        const choice = picked[q.id];
        return (
          <Card key={q.id} className="gap-1.5 p-3.5">
            <Txt className="text-base font-semibold">
              Câu {q.id}. {q.text}
            </Txt>
            <Txt className="text-sm text-red-700">
              Bạn chọn: {choice === undefined ? 'Chưa trả lời' : `${String.fromCharCode(65 + choice)}. ${q.options[choice]}`}
            </Txt>
            <Txt className="text-sm font-medium text-green-700">
              Đáp án đúng: {String.fromCharCode(65 + q.answer)}. {q.options[q.answer]}
            </Txt>
          </Card>
        );
      })}
    </View>
  );
};

const QuizScreen = () => {
  const router = useRouter();
  const { mode = 'practice', examId, ids, category } = useLocalSearchParams<Params>();
  const { data: allQuestions, isLoading } = useQuestions();
  const {
    licenseClass,
    wrongIds,
    bookmarkIds,
    addWrong,
    removeWrong,
    markAnswered,
    addExamHistory,
    toggleBookmark,
    saveExamScore,
    saveExamDraft,
    clearExamDraft,
    examReveal,
  } = useSettings();
  const insets = useSafeAreaInsets();
  const hydrated = useSettingsHydrated();

  const isExam = mode === 'exam';
  const fixedExamId = isExam && examId ? Number(examId) : undefined;
  // Fixed and random exams both follow the chosen class's question count, time and pass mark.
  const rules = examRulesFor(licenseClass);
  const examKey = fixedExamId !== undefined ? fixedExamKey(licenseClass, fixedExamId) : undefined;
  const passCount = isExam ? rules.passCount : undefined;

  const questions = useMemo(() => {
    if (!allQuestions || !hydrated) return [];
    if (ids) {
      const byId = new Map(allQuestions.map((q) => [q.id, q]));
      return ids.split(',').flatMap((id) => byId.get(Number(id)) ?? []);
    }
    if (mode === 'critical') return allQuestions.filter((q) => q.isCritical);
    if (mode === 'wrong') return allQuestions.filter((q) => wrongIds.includes(q.id));
    if (category) return allQuestions.filter((q) => q.category === category);
    if (isExam) {
      const exam = fixedExamsFor(licenseClass).find((e) => e.id === fixedExamId);
      if (!exam) return makeClassExam(licenseClass, allQuestions);
      const byId = new Map(allQuestions.map((q) => [q.id, q]));
      return exam.questionIds.flatMap((id) => byId.get(id) ?? []);
    }
    return allQuestions;
    // wrongIds is read once when the quiz starts, so answering doesn't reshuffle the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allQuestions, mode, fixedExamId, ids, category, hydrated, rules.questionCount, licenseClass]);

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Picked>({});
  const [hintOpen, setHintOpen] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showFail, setShowFail] = useState(false);
  const [timeLeft, setTimeLeft] = useState(rules.durationSec);
  const [timedOut, setTimedOut] = useState(false);
  const [dialog, setDialog] = useState<'finish' | 'exit' | null>(null);
  const draftRestored = useRef(false);
  const [allowLeave, setAllowLeave] = useState(false);
  const pendingLeave = useRef<(() => void) | null>(null);

  // Resume a saved draft of a fixed exam once settings are loaded.
  useEffect(() => {
    if (!hydrated || draftRestored.current || examKey === undefined) return;
    draftRestored.current = true;
    const draft = useSettings.getState().examDrafts[examKey];
    if (draft) {
      setPicked(draft.picked);
      setIndex(draft.index);
      setTimeLeft(draft.remainingSec);
    }
  }, [hydrated, examKey]);

  // Practice saves each answer as it is picked (see onSelect); an exam saves them all when it ends.
  // Only answered questions count, so skipped ones don't land in "Câu đã sai".
  const recordAnswers = () => {
    const answered = questions.filter((q) => picked[q.id] !== undefined);
    markAnswered(answered.map((q) => q.id));
    addWrong(answered.filter((q) => picked[q.id] !== q.answer).map((q) => q.id));
    removeWrong(answered.filter((q) => picked[q.id] === q.answer).map((q) => q.id));
  };

  const submit = (reason: 'submit' | 'timeout' = 'submit') => {
    if (isExam) recordAnswers();
    const result = gradeExam(questions, picked, passCount);
    if (examKey !== undefined) {
      saveExamScore(examKey, { correct: result.correct, total: result.total, passed: result.passed });
      clearExamDraft(examKey);
    }
    if (isExam) {
      addExamHistory({
        licenseClass,
        examId: fixedExamId,
        correct: result.correct,
        total: result.total,
        passed: result.passed,
        finishedAt: Date.now(),
      });
    }
    if (isExam && result.passed) setShowPass(true);
    if (isExam && !result.passed) setShowFail(true);
    setTimedOut(reason === 'timeout');
    setDialog(null);
    setFinished(true);
  };

  const examRunning = isExam && !finished && questions.length > 0;

  // Swipe left/right to move between questions.
  const swipeRef = useRef({ next: () => {}, prev: () => {} });
  swipeRef.current = {
    next: () => setIndex((i) => Math.min(i + 1, questions.length - 1)),
    prev: () => setIndex((i) => Math.max(i - 1, 0)),
  };
  // Ignore option taps that are really the end of a swipe.
  const swipingRef = useRef(false);
  const pan = usePanGesture({
    activeOffsetX: [-25, 25],
    failOffsetY: [-15, 15],
    cancelsJSResponder: true,
    runOnJS: true,
    onActivate: () => {
      swipingRef.current = true;
    },
    onFinalize: () => {
      setTimeout(() => {
        swipingRef.current = false;
      }, 50);
    },
    onDeactivate: (event) => {
      if (event.canceled) return;
      if (event.translationX <= -SWIPE_DISTANCE) swipeRef.current.next();
      else if (event.translationX >= SWIPE_DISTANCE) swipeRef.current.prev();
    },
  });

  useEffect(() => {
    if (!examRunning) return;
    const timer = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(timer);
  }, [examRunning]);

  useEffect(() => {
    if (examRunning && timeLeft === 0) submit('timeout');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examRunning, timeLeft]);

  // Ask before leaving an exam in progress.
  usePreventRemove(examRunning && !allowLeave, ({ repeat }) => {
    pendingLeave.current = repeat;
    setDialog('exit');
  });

  if (isLoading || !hydrated) return <LoadingView message="Đang tải câu hỏi…" />;
  if (questions.length === 0) {
    return <Txt className="mt-10 text-center text-slate-600">Chưa có câu hỏi nào trong mục này.</Txt>;
  }

  if (finished) {
    const result = gradeExam(questions, picked, passCount);
    const wrongQuestionIds = questions.filter((q) => picked[q.id] !== q.answer).map((q) => q.id);
    const reviewWrong = () => {
      setShowFail(false);
      router.replace({ pathname: '/quiz', params: { mode: 'practice', ids: wrongQuestionIds.join(',') } });
    };
    return (
      <ScrollView className="flex-1 bg-page" contentContainerClassName="gap-3 px-[18px] pb-8">
        <Stack.Screen options={{ title: isExam ? 'Kết quả thi thử' : 'Kết quả', headerRight: () => null }} />
        <ResultSummary
          result={result}
          answered={Object.keys(picked).length}
          isExam={isExam}
          subtitle={
            isExam
              ? `${fixedExamId === undefined ? 'Đề ngẫu nhiên' : `Đề số ${String(fixedExamId).padStart(2, '0')}`} · Hạng ${licenseClass}`
              : quizTitle(mode, fixedExamId, category)
          }
          timeText={isExam ? (timedOut ? 'Hết giờ' : formatTime(rules.durationSec - timeLeft)) : undefined}
          critical={{
            total: questions.filter((q) => q.isCritical).length,
            correct: questions.filter((q) => q.isCritical && picked[q.id] === q.answer).length,
          }}
          onReview={wrongQuestionIds.length > 0 ? reviewWrong : undefined}
          onRetry={
            isExam
              ? () => router.replace({ pathname: '/quiz', params: fixedExamId === undefined ? { mode } : { mode, examId: String(fixedExamId) } })
              : undefined
          }
          onOther={() => (isExam ? router.replace('/exam') : router.back())}
          otherLabel={isExam ? 'Chọn đề thi khác' : 'Quay lại'}
        />
        {isExam ? <WrongAnswers questions={questions} picked={picked} /> : null}
        <PassCelebration
          visible={showPass}
          correct={result.correct}
          total={result.total}
          onClose={() => setShowPass(false)}
        />
        <FailEncouragement
          visible={showFail}
          correct={result.correct}
          total={result.total}
          passCount={result.passCount}
          criticalFailed={result.criticalFailed}
          onClose={() => setShowFail(false)}
          onReview={reviewWrong}
        />
      </ScrollView>
    );
  }

  const question = questions[index];
  if (!question) return null;
  const isLast = index === questions.length - 1;
  const answered = picked[question.id] !== undefined;
  const showAnswer = answered && (!isExam || examReveal === 'instant');
  const answeredCount = Object.keys(picked).length;
  const correctCount = questions.filter((q) => picked[q.id] === q.answer).length;
  const bookmarked = bookmarkIds.includes(question.id);
  const lowTime = isExam && timeLeft <= 120;

  const stats: QuizStat[] = isExam
    ? [
        { icon: Timer, color: lowTime ? '#dc2626' : '#2563eb', value: formatTime(timeLeft), label: 'Còn lại' },
        { icon: FileText, color: '#2563eb', value: `${answeredCount}/${questions.length}`, label: 'Đã làm' },
        {
          icon: Target,
          color: '#2563eb',
          value: `${Math.round((answeredCount / questions.length) * 100)}%`,
          label: 'Tiến độ',
        },
      ]
    : [
        { icon: CircleCheck, color: '#16a34a', value: String(correctCount), label: 'Câu đúng' },
        { icon: CircleX, color: '#dc2626', value: String(answeredCount - correctCount), label: 'Câu sai' },
        { icon: FileText, color: '#2563eb', value: String(questions.length - answeredCount), label: 'Còn lại' },
      ];

  return (
    <GestureDetector gesture={pan}>
      <View className="flex-1 bg-page">
        <Stack.Screen
          options={{
            title: quizTitle(mode, fixedExamId, category),
            headerRight: isExam
              ? () => (
                  <Pressable
                    onPress={() => setDialog('finish')}
                    accessibilityLabel="Nộp bài"
                    hitSlop={6}
                    className="mr-3 h-9 flex-row items-center gap-1.5 rounded-full bg-red-50 px-3 active:opacity-80"
                  >
                    <Flag size={16} color="#dc2626" strokeWidth={2.5} />
                    <Txt className="text-sm font-semibold text-red-600">Nộp bài</Txt>
                  </Pressable>
                )
              : undefined,
          }}
        />
        <ScrollView className="flex-1" contentContainerClassName="gap-3 px-[18px] pb-6 pt-1">
          <QuizProgress
            current={index + 1}
            total={questions.length}
            answeredAt={questions.map((q) => picked[q.id] !== undefined)}
            stats={stats}
          />
          <QuestionCard
            question={question}
            number={index + 1}
            selected={picked[question.id]}
            showAnswer={showAnswer}
            onSelect={(choice) => {
              if (swipingRef.current) return;
              setPicked((p) => ({ ...p, [question.id]: choice }));
              // Save right away: learners often leave practice without reaching "Nộp bài".
              if (!isExam) {
                markAnswered([question.id]);
                (choice === question.answer ? removeWrong : addWrong)([question.id]);
              }
            }}
          />
          <HintBox
            question={question}
            answered={answered}
            allowMemo={!isExam || examReveal === 'instant'}
            open={hintOpen[question.id] ?? false}
            onToggle={() => setHintOpen((h) => ({ ...h, [question.id]: !h[question.id] }))}
          />
          <ExitExamDialog
            visible={dialog !== null}
            intent={dialog ?? 'exit'}
            answered={answeredCount}
            total={questions.length}
            timeLeft={timeLeft}
            canSave={examKey !== undefined}
            onFinish={() => submit()}
            onSaveAndExit={() => {
              if (examKey !== undefined) {
                saveExamDraft(examKey, { picked, index, remainingSec: timeLeft });
              }
              setDialog(null);
              setAllowLeave(true);
              const leave = pendingLeave.current;
              if (leave) leave();
              else router.back();
            }}
            onContinue={() => setDialog(null)}
          />
        </ScrollView>
        <View
          className="flex-row items-center gap-3 rounded-t-[22px] bg-white px-[18px] pt-3 shadow-bar"
          style={{ paddingBottom: Math.max(insets.bottom, 12) + 8 }}
        >
          <Button
            className="flex-1"
            pill
            variant="outline"
            label="Câu trước"
            icon={ChevronLeft}
            disabled={index === 0}
            onPress={() => setIndex((i) => i - 1)}
          />
          <Pressable
            onPress={() => toggleBookmark(question.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: bookmarked }}
            className="items-center gap-0.5 px-1 active:opacity-70"
          >
            <Bookmark size={22} color="#d97706" fill={bookmarked ? '#d97706' : 'transparent'} strokeWidth={2} />
            <Txt className="text-xs font-medium text-slate-700">{bookmarked ? 'Đã lưu' : 'Đánh dấu'}</Txt>
          </Pressable>
          <Button
            className="flex-1"
            pill
            label={isLast ? 'Nộp bài' : 'Câu tiếp'}
            trailingIcon={isLast ? undefined : ChevronRight}
            onPress={() => (isLast ? submit() : setIndex((i) => i + 1))}
          />
        </View>
      </View>
    </GestureDetector>
  );
};

/** Header title for each way into the quiz. */
const quizTitle = (mode: QuizMode, examId?: number, category?: string) => {
  if (mode === 'exam') return examId === undefined ? 'Đề ngẫu nhiên' : `Thi thử (Đề số ${String(examId).padStart(2, '0')})`;
  if (mode === 'critical') return 'Câu điểm liệt';
  if (mode === 'wrong') return 'Câu làm sai';
  if (category) return TOPIC_META.find((t) => t.id === category)?.chapter ?? 'Ôn tập';
  return 'Ôn tập';
};

export const generateMetadata = routeMetadata('/quiz');

export default QuizScreen;
