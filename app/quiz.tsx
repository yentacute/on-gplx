import { Modal } from '@ant-design/react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useQuestions } from '@/api/queries';
import { AppButton } from '@/components/AppButton';
import { ExitExamDialog } from '@/components/ExitExamDialog';
import { FailEncouragement } from '@/components/FailEncouragement';
import { HintBox } from '@/components/HintBox';
import { LoadingView } from '@/components/LoadingView';
import { PassCelebration } from '@/components/PassCelebration';
import { PracticeComplete } from '@/components/PracticeComplete';
import { QuestionCard } from '@/components/QuestionCard';
import { QuizProgress } from '@/components/QuizProgress';
import { ResultSummary } from '@/components/ResultSummary';
import { TOPIC_META } from '@/data/topics';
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
/** A fast flick (px/s) changes question even if the drag was short. */
const SWIPE_VELOCITY = 600;
const SLIDE_OUT = { duration: 160, easing: Easing.in(Easing.quad) };
const SLIDE_IN = { duration: 220, easing: Easing.out(Easing.cubic) };
const SNAP_BACK = { damping: 20, stiffness: 220 };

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
  const { mode = 'practice', examId, ids, category } = useLocalSearchParams<Params>();
  const { data: allQuestions, isLoading } = useQuestions();
  const { licenseClass, wrongIds, answeredIds, addWrong, removeWrong, savePicks, unmarkAnswered, saveExamScore, saveExamDraft, clearExamDraft, examReveal } =
    useSettings();
  const hydrated = useSettingsHydrated();

  const isExam = mode === 'exam';
  // Whole-bank, chapter and điểm liệt practice continue where the learner left off. "Câu làm sai" and
  // hand-picked lists (review after an exam, tips) are for answering again, so they start blank.
  const continues = !isExam && mode !== 'wrong' && !ids;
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
  // Practice only: the question whose answer completed the set, so it can offer "Hoàn thành" right there.
  const [completedAtId, setCompletedAtId] = useState<number>();
  const [showPass, setShowPass] = useState(false);
  const [showFail, setShowFail] = useState(false);
  const [timeLeft, setTimeLeft] = useState(rules.durationSec);
  const [timedOut, setTimedOut] = useState(false);
  const [dialog, setDialog] = useState<'finish' | 'exit' | null>(null);
  const draftRestored = useRef(false);
  const [allowLeave, setAllowLeave] = useState(false);
  const pendingLeave = useRef<(() => void) | null>(null);

  // Put earlier answers back and open at the first question not yet answered.
  const resumed = useRef(false);
  useEffect(() => {
    if (!continues || resumed.current || questions.length === 0) return;
    resumed.current = true;
    const { answeredIds: savedIds, pickedAnswers } = useSettings.getState();
    const prior: Picked = {};
    for (const q of questions) {
      const choice = pickedAnswers[q.id];
      if (choice !== undefined) prior[q.id] = choice;
    }
    setPicked(prior);
    // Older app versions saved only answeredIds, so the position comes from there, not from the picks.
    const answered = new Set(savedIds);
    const firstOpen = questions.findIndex((q) => !answered.has(q.id));
    if (firstOpen > 0) setIndex(firstOpen);
  }, [continues, questions]);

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
    savePicks(picked);
    addWrong(answered.filter((q) => picked[q.id] !== q.answer).map((q) => q.id));
    removeWrong(answered.filter((q) => picked[q.id] === q.answer).map((q) => q.id));
  };

  const submit = (reason: 'submit' | 'timeout' = 'submit') => {
    recordAnswers();
    const result = gradeExam(questions, picked, passCount);
    if (examKey !== undefined) {
      saveExamScore(examKey, { correct: result.correct, total: result.total, passed: result.passed });
      clearExamDraft(examKey);
    }
    if (result.passed) setShowPass(true);
    else setShowFail(true);
    setTimedOut(reason === 'timeout');
    setDialog(null);
    setFinished(true);
  };

  const examRunning = isExam && !finished && questions.length > 0;

  // Save a fixed exam as it goes, so closing the app midway doesn't lose it.
  useEffect(() => {
    if (!examRunning || examKey === undefined || Object.keys(picked).length === 0) return;
    saveExamDraft(examKey, { picked, index, remainingSec: timeLeft });
    // The clock ticks every second; saving on each answer or question change is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examRunning, examKey, picked, index]);

  // Swipe left/right to move between questions: the page follows the finger on the UI thread,
  // then slides out and the next question slides in from the other side.
  const { width: screenWidth } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const canPrev = useSharedValue(false);
  const canNext = useSharedValue(false);
  useEffect(() => {
    canPrev.value = index > 0;
    canNext.value = index < questions.length - 1;
  }, [index, questions.length, canPrev, canNext]);

  const slideTo = (step: 1 | -1) => {
    setIndex((i) => Math.min(Math.max(i + step, 0), questions.length - 1));
    // The new question enters from the side opposite to where the old one left.
    translateX.value = step * screenWidth * 0.35;
    translateX.value = withTiming(0, SLIDE_IN);
  };
  const slideRef = useRef(slideTo);
  slideRef.current = slideTo;
  const goTo = (step: 1 | -1) => slideRef.current(step);

  // Ignore option taps that are really the end of a swipe.
  const swipingRef = useRef(false);
  const setSwiping = (value: boolean) => {
    if (value) swipingRef.current = true;
    else setTimeout(() => (swipingRef.current = false), 50);
  };
  const pan = usePanGesture({
    activeOffsetX: [-20, 20],
    failOffsetY: [-15, 15],
    cancelsJSResponder: true,
    onActivate: () => {
      'worklet';
      scheduleOnRN(setSwiping, true);
    },
    onUpdate: (event) => {
      'worklet';
      const blocked = (event.translationX < 0 && !canNext.value) || (event.translationX > 0 && !canPrev.value);
      // Rubber-band at the first and last question.
      translateX.value = blocked ? event.translationX * 0.25 : event.translationX;
    },
    onDeactivate: (event) => {
      'worklet';
      const flick = Math.abs(event.velocityX) > SWIPE_VELOCITY;
      const goNext = (event.translationX <= -SWIPE_DISTANCE || (flick && event.velocityX < 0)) && canNext.value;
      const goPrev = (event.translationX >= SWIPE_DISTANCE || (flick && event.velocityX > 0)) && canPrev.value;
      if (!goNext && !goPrev) {
        translateX.value = withSpring(0, SNAP_BACK);
        return;
      }
      const step = goNext ? 1 : -1;
      translateX.value = withTiming(-step * screenWidth, SLIDE_OUT, (done) => {
        if (done) scheduleOnRN(goTo, step);
      });
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setSwiping, false);
    },
  });
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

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

  if (finished && !isExam) {
    const topic = TOPIC_META.find((t) => t.id === category);
    const subject =
      mode === 'wrong'
        ? 'các câu làm sai'
        : mode === 'critical'
          ? `${questions.length} câu điểm liệt`
          : ids
            ? `${questions.length} câu hỏi trong phần này`
            : topic
              ? `câu hỏi theo chủ đề “${topic.title}”`
              : `toàn bộ ${questions.length} câu hỏi`;
    return (
      <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="p-3">
        <Stack.Screen options={{ headerRight: () => null }} />
        <PracticeComplete subject={subject} onBack={() => router.back()} />
      </ScrollView>
    );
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
          timeText={timedOut ? 'Hết giờ' : `Làm trong ${formatTime(rules.durationSec - timeLeft)}`}
          timedOut={timedOut}
          onBack={() => router.back()}
          onReview={wrongQuestionIds.length > 0 ? reviewWrong : undefined}
        />
        <WrongAnswers questions={questions} picked={picked} />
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

  // Practice is complete once every question is answered, counting answers saved in earlier sessions.
  const savedIds = new Set(continues ? answeredIds : []);
  const firstOpenIndex = questions.findIndex((q) => picked[q.id] === undefined && !savedIds.has(q.id));
  const practiceDone = !isExam && firstOpenIndex === -1;
  const canComplete = practiceDone && (isLast || completedAtId === question.id);

  const nextButton: { label: string; icon: 'checkmark-done' | 'chevron-forward' | 'arrow-undo'; onPress: () => void } =
    isExam && isLast
      ? { label: 'Nộp bài', icon: 'checkmark-done', onPress: () => submit() }
      : canComplete
        ? { label: 'Hoàn thành', icon: 'checkmark-done', onPress: () => setFinished(true) }
        : isLast
          ? { label: 'Câu chưa làm', icon: 'arrow-undo', onPress: () => setIndex(firstOpenIndex) }
          : { label: 'Câu sau', icon: 'chevron-forward', onPress: () => goTo(1) };

  const confirmChoice = () => {
    if (pendingChoice === undefined) return;
    setPicked((p) => ({ ...p, [question.id]: pendingChoice }));
    // Save right away: learners often leave practice without reaching the last question.
    if (!isExam) {
      savePicks({ [question.id]: pendingChoice });
      if (questions.every((q) => q.id === question.id || picked[q.id] !== undefined || savedIds.has(q.id))) {
        setCompletedAtId(question.id);
      }
      (pendingChoice === question.answer ? removeWrong : addWrong)([question.id]);
    }
  };

  // Practice only: clear this set's answers and start again from question 1.
  // "Câu làm sai" history stays, so the wrong-answer list isn't wiped by a restart.
  const restart = () => {
    // Lists that always start blank don't own the saved progress, so they leave it alone.
    if (continues) unmarkAnswered(questions.map((q) => q.id));
    setPicked({});
    setPending({});
    setHintOpen({});
    setCompletedAtId(undefined);
    setIndex(0);
    translateX.value = 0;
  };
  const askRestart = () => {
    const saved = new Set(continues ? useSettings.getState().answeredIds : []);
    const clearCount = questions.filter((q) => picked[q.id] !== undefined || saved.has(q.id)).length;
    if (clearCount === 0) return restart();
    Modal.alert('Làm lại từ đầu?', `Xóa ${clearCount} câu đã trả lời trong phần này và quay về câu 1.`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Làm lại', onPress: restart },
    ]);
  };

  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1 }}>
        <QuizProgress
          current={index + 1}
          total={questions.length}
          timeLeft={isExam ? timeLeft : undefined}
        />
        <Animated.View style={[{ flex: 1 }, slideStyle]} className="bg-slate-50">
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
          ) : (
            <Stack.Screen
              options={{
                headerRight: () => (
                  <Pressable
                    onPress={askRestart}
                    accessibilityRole="button"
                    accessibilityLabel="Làm lại từ đầu"
                    hitSlop={8}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.6 : 1,
                      marginRight: 12,
                      width: 40,
                      height: 40,
                      alignItems: 'center',
                      justifyContent: 'center',
                    })}
                  >
                    <Ionicons name="refresh" size={22} color="#2563eb" />
                  </Pressable>
                ),
              }}
            />
          )}
          <QuestionCard
            question={question}
            selected={picked[question.id] ?? pendingChoice}
            showAnswer={showAnswer}
            onConfirm={pendingChoice !== undefined ? confirmChoice : undefined}
            onNext={isLast || canComplete ? undefined : () => goTo(1)}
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
        </Animated.View>
        <View
          className="gap-3 border-t border-slate-200 bg-white px-3 pt-4"
          style={{ paddingBottom: insets.bottom + 14 }}
        >
          <View className="flex-row gap-3">
            <AppButton
              flex
              variant="secondary"
              label="Câu trước"
              icon="chevron-back"
              disabled={index === 0}
              onPress={() => goTo(-1)}
            />
            <AppButton
              flex
              label={nextButton.label}
              icon={nextButton.icon}
              // Skipped to the last question without answering it: nowhere else to go yet.
              disabled={!isExam && isLast && firstOpenIndex === index}
              onPress={nextButton.onPress}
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
