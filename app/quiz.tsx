import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useQuestions } from '@/api/queries';
import { AppButton } from '@/components/AppButton';
import { ExitExamDialog } from '@/components/ExitExamDialog';
import { FailEncouragement } from '@/components/FailEncouragement';
import { HintBox } from '@/components/HintBox';
import { LoadingView } from '@/components/LoadingView';
import { PassCelebration } from '@/components/PassCelebration';
import { QuestionCard } from '@/components/QuestionCard';
import { QuizProgress } from '@/components/QuizProgress';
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
  /** "1": open at the first question not yet answered (practice mode). */
  resume?: string;
};

type Picked = Record<number, number>;

const SWIPE_DISTANCE = 60;

const WrongAnswers = ({ questions, picked }: { questions: Question[]; picked: Picked }) => {
  const wrong = questions.filter((q) => picked[q.id] !== q.answer);
  if (wrong.length === 0) return null;
  return (
    <View className="gap-3">
      <Text className="text-base font-semibold text-slate-900">Các câu sai ({wrong.length})</Text>
      {wrong.map((q) => {
        const choice = picked[q.id];
        return (
          <View key={q.id} className="gap-2 rounded-2xl border border-slate-200 bg-white p-3">
            <Text className="font-semibold text-slate-900">
              Câu {q.id}. {q.text}
            </Text>
            <Text className="text-sm font-medium text-red-600">
              Bạn chọn: {choice === undefined ? 'Chưa trả lời' : `${choice + 1}. ${q.options[choice]}`}
            </Text>
            <Text className="text-sm font-medium text-green-700">
              Đáp án đúng: {q.answer + 1}. {q.options[q.answer]}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

const QuizScreen = () => {
  const router = useRouter();
  const { mode = 'practice', examId, ids, category, resume } = useLocalSearchParams<Params>();
  const { data: allQuestions, isLoading } = useQuestions();
  const { licenseClass, wrongIds, addWrong, removeWrong, markAnswered, saveExamScore, saveExamDraft, clearExamDraft, examReveal } =
    useSettings();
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

  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Picked>({});
  // Tapped but not yet confirmed; only used when the answer is revealed on confirm.
  const [pending, setPending] = useState<Picked>({});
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

  // "Tiến độ học tập" on the home screen opens practice at the first question not yet answered.
  const resumed = useRef(false);
  useEffect(() => {
    if (resume !== '1' || isExam || resumed.current || questions.length === 0) return;
    resumed.current = true;
    const answered = new Set(useSettings.getState().answeredIds);
    const firstOpen = questions.findIndex((q) => !answered.has(q.id));
    if (firstOpen > 0) setIndex(firstOpen);
  }, [resume, isExam, questions]);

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
    return <Text className="mt-10 text-center text-slate-600">Chưa có câu hỏi nào trong mục này.</Text>;
  }

  if (finished) {
    const result = gradeExam(questions, picked, passCount);
    const wrongQuestionIds = questions.filter((q) => picked[q.id] !== q.answer).map((q) => q.id);
    const reviewWrong = () => {
      setShowFail(false);
      router.replace({ pathname: '/quiz', params: { mode: 'practice', ids: wrongQuestionIds.join(',') } });
    };
    return (
      <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="gap-3 p-3">
        <Stack.Screen options={{ headerRight: () => null }} />
        <ResultSummary
          result={result}
          answered={Object.keys(picked).length}
          isExam={isExam}
          timeText={
            isExam ? (timedOut ? 'Hết giờ' : `Làm trong ${formatTime(rules.durationSec - timeLeft)}`) : undefined
          }
          timedOut={timedOut}
          onBack={() => router.back()}
          onReview={isExam && wrongQuestionIds.length > 0 ? reviewWrong : undefined}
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
  const revealsAnswer = !isExam || examReveal === 'instant';
  const showAnswer = answered && revealsAnswer;
  const answeredCount = Object.keys(picked).length;
  const pendingChoice = answered ? undefined : pending[question.id];

  const confirmChoice = () => {
    if (pendingChoice === undefined) return;
    setPicked((p) => ({ ...p, [question.id]: pendingChoice }));
    // Save right away: learners often leave practice without reaching "Nộp bài".
    if (!isExam) {
      markAnswered([question.id]);
      (pendingChoice === question.answer ? removeWrong : addWrong)([question.id]);
    }
  };

  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1 }}>
        <QuizProgress
          current={index + 1}
          total={questions.length}
          answered={answeredCount}
          timeLeft={isExam ? timeLeft : undefined}
        />
        <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="gap-3 p-3">
          {isExam ? (
            <Stack.Screen
              options={{
                headerRight: () => (
                  <Pressable
                    onPress={() => setDialog('finish')}
                    accessibilityLabel="Kết thúc thi"
                    hitSlop={6}
                    style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1, marginRight: 12 })}
                  >
                    <View className="h-9 flex-row items-center gap-1.5 rounded-full bg-red-50 px-3">
                      <Ionicons name="flag" size={16} color="#dc2626" />
                      <Text className="text-sm font-semibold text-red-600">Kết thúc thi</Text>
                    </View>
                  </Pressable>
                ),
              }}
            />
          ) : null}
          <QuestionCard
            question={question}
            selected={picked[question.id] ?? pendingChoice}
            showAnswer={showAnswer}
            onSelect={(choice) => {
              if (swipingRef.current) return;
              // Revealing modes wait for "Xác nhận"; a hidden-answer exam can keep changing its pick.
              if (revealsAnswer) setPending((p) => ({ ...p, [question.id]: choice }));
              else setPicked((p) => ({ ...p, [question.id]: choice }));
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
          className="gap-3 border-t border-slate-200 bg-white px-3 pt-4"
          style={{ paddingBottom: insets.bottom + 14 }}
        >
          {pendingChoice !== undefined ? (
            <AppButton label="Xác nhận" icon="checkmark" onPress={confirmChoice} />
          ) : null}
          <View className="flex-row gap-3">
            <AppButton
              flex
              variant="secondary"
              label="Câu trước"
              icon="chevron-back"
              disabled={index === 0}
              onPress={() => setIndex((i) => i - 1)}
            />
            <AppButton
              flex
              label={isLast ? 'Nộp bài' : 'Câu sau'}
              icon={isLast ? 'checkmark-done' : 'chevron-forward'}
              onPress={() => (isLast ? submit() : setIndex((i) => i + 1))}
            />
          </View>
          <Text className="text-center text-xs text-slate-400">Vuốt sang trái hoặc phải để chuyển câu</Text>
        </View>
      </View>
    </GestureDetector>
  );
};

export const generateMetadata = routeMetadata('/quiz');

export default QuizScreen;
