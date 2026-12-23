import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import {
  addStudySeconds,
  clearExamDraft,
  getAnswers,
  getExamDrafts,
  getExamReveal,
  getLicenseClass,
  getSaved,
  loadQuestions,
  recordAnswer,
  recordAnswers,
  recordExamAttempt,
  recordExamScore,
  resetAnswers,
  saveExamDraft,
  toggleSaved,
  useStored,
  weakQuestionIds,
} from '../lib/progress';
import { blueprintExam, withClassCritical } from '../lib/blueprint';
import type { ExamBlueprintPart, Question } from '../lib/types';

type ExamRules = { key: string; durationSec: number; passCount: number };

type Props = {
  title: string;
  subtitle?: string;
  backHref: string;
  /** Question ids in order. Omit with `source` to build the list from the learner's own history. */
  ids?: number[];
  /** "wrong": questions answered wrong, most-missed first. "saved": bookmarked questions. */
  source?: 'wrong' | 'saved';
  /** Present for a timed exam: answers stay hidden until the exam is submitted. */
  exam?: ExamRules;
  /** Where "Đề khác" goes after an exam. */
  moreHref?: string;
  /** Build a fresh random exam in the browser: 3 câu điểm liệt plus random others from the class. */
  randomFor?: { classId: string; size: number; blueprint?: ExamBlueprintPart[] };
  /** The class's own câu điểm liệt (motorbike classes); other bank questions then don't count as điểm liệt. */
  criticalIds?: number[];
  /** License class shown as a badge in the top bar; practice falls back to the learner's chosen class. */
  classId?: string;
};

const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const shuffle = <T,>(items: T[]) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

const randomExam = (pool: Question[], size: number) => {
  const critical = shuffle(pool.filter((q) => q.critical)).slice(0, 3);
  const rest = shuffle(pool.filter((q) => !q.critical)).slice(0, size - critical.length);
  return shuffle([...critical, ...rest]);
};

type Status = 'right' | 'wrong' | 'picked' | 'empty';

export default function Quiz({ title, subtitle, backHref, ids, source, exam, moreHref, randomFor, classId, criticalIds }: Props) {
  const badgeClass = useStored(() => classId ?? getLicenseClass(), classId ?? '');
  const onlyWrong = source === 'wrong';
  const saved = useStored(getSaved, []);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [index, setIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const [remaining, setRemaining] = useState(exam?.durationSec ?? 0);
  const [resumedExam, setResumedExam] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);

  const isExam = Boolean(exam);
  // Random exams draw new questions each time, so only fixed ones can be continued.
  const draftKey = randomFor ? undefined : exam?.key;
  const reveal = !isExam || reviewing;
  // Exam setting from the class page: show right/wrong after each answer instead of only at the end.
  const revealMode = useStored(getExamReveal, 'submit');
  const instant = isExam && revealMode === 'each';

  useEffect(() => {
    loadQuestions().then((bank) => {
      const all = withClassCritical(bank, criticalIds);
      const byId = new Map(all.map((q) => [q.id, q]));
      const log = getAnswers();
      const classPool = randomFor ? all.filter((q) => q.classes.includes(randomFor.classId)) : [];
      const list = randomFor
        ? randomFor.blueprint
          ? blueprintExam(classPool, randomFor.blueprint)
          : randomExam(classPool, randomFor.size)
        : source
          ? (source === 'wrong' ? weakQuestionIds(log) : getSaved()).flatMap((id) => byId.get(id) ?? [])
          : (ids ?? []).flatMap((id) => byId.get(id) ?? []);
      setQuestions(list);
      if (!isExam) {
        // Practice keeps earlier answers so learners can pick up where they left off.
        const prior: Record<number, number> = {};
        for (const q of list) if (log[q.id] && !onlyWrong) prior[q.id] = log[q.id]!.picked;
        setPicked(prior);
        const firstOpen = list.findIndex((q) => prior[q.id] === undefined);
        setIndex(firstOpen === -1 ? 0 : firstOpen);
      }
      const draft = draftKey ? getExamDrafts()[draftKey] : undefined;
      if (draft) {
        setPicked(draft.picked);
        setIndex(Math.min(draft.index, list.length - 1));
        setRemaining(draft.remaining);
        setResumedExam(true);
      }
    });
  }, []);

  // Save an exam after each answer or question change, and when the page is closed or reloaded.
  const saveDraft = () => {
    if (!draftKey || !questions || submitted || Object.keys(picked).length === 0) return;
    saveExamDraft(draftKey, { picked, index, remaining });
  };
  const saveDraftRef = useRef(saveDraft);
  saveDraftRef.current = saveDraft;
  useEffect(() => saveDraftRef.current(), [questions, picked, index]);
  useEffect(() => {
    const onHide = () => saveDraftRef.current();
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, []);

  const restartExam = () => {
    if (!exam || !draftKey) return;
    clearExamDraft(draftKey);
    setPicked({});
    setIndex(0);
    setRemaining(exam.durationSec);
    setResumedExam(false);
  };

  const submit = useCallback(() => {
    if (!questions || !exam) return;
    const correct = questions.filter((q) => picked[q.id] === q.answer).length;
    const criticalFailed = questions.some((q) => q.critical && picked[q.id] !== q.answer);
    recordAnswers(
      questions.flatMap((q) =>
        picked[q.id] === undefined ? [] : [{ id: q.id, picked: picked[q.id]!, correct: picked[q.id] === q.answer }],
      ),
    );
    recordExamAttempt({
      key: exam.key,
      title,
      correct,
      total: questions.length,
      passed: !criticalFailed && correct >= exam.passCount,
      at: Date.now(),
      seconds: exam.durationSec - remaining,
    });
    recordExamScore(exam.key, {
      correct,
      total: questions.length,
      passed: !criticalFailed && correct >= exam.passCount,
      at: Date.now(),
    });
    if (draftKey) clearExamDraft(draftKey);
    setSubmitted(true);
    setConfirmSubmit(false);
    window.scrollTo({ top: 0 });
  }, [questions, picked, exam, remaining, title, draftKey]);

  // Exam countdown; submits by itself when time runs out.
  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    if (!exam || !questions || submitted) return;
    const timer = setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          clearInterval(timer);
          submitRef.current();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [exam, questions, submitted]);

  // Time on this screen while the tab is visible counts as study time.
  useEffect(() => {
    let last = Date.now();
    const flush = () => {
      const now = Date.now();
      if (document.visibilityState === 'visible') addStudySeconds(Math.min((now - last) / 1000, 60));
      last = now;
    };
    const timer = setInterval(flush, 15000);
    const onHide = () => flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      flush();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  const current = questions?.[index];

  const choose = (option: number) => {
    if (!current || (submitted && isExam)) return;
    if ((!isExam || instant) && picked[current.id] !== undefined) return;
    setPicked((p) => ({ ...p, [current.id]: option }));
    if (!isExam) recordAnswer(current.id, option, option === current.answer);
  };

  const go = (next: number) => {
    if (!questions) return;
    setIndex(Math.max(0, Math.min(questions.length - 1, next)));
    setGridOpen(false);
  };

  // Practice only: clear this set's answers and go back to question 1. In "Câu hay sai" the
  // history is kept, otherwise the restart would empty the list being practiced.
  const restart = () => {
    if (!questions) return;
    if (!onlyWrong) resetAnswers(questions.map((x) => x.id));
    setPicked({});
    setConfirmRestart(false);
    go(0);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (/^[1-4]$/.test(e.key) && current && Number(e.key) <= current.options.length) choose(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const statusOf = (q: Question): Status => {
    const p = picked[q.id];
    if (p === undefined) return 'empty';
    if (!reveal && !instant) return 'picked';
    return p === q.answer ? 'right' : 'wrong';
  };

  const stats = useMemo(() => {
    const list = questions ?? [];
    const answered = list.filter((q) => picked[q.id] !== undefined);
    const right = answered.filter((q) => picked[q.id] === q.answer).length;
    return { answered: answered.length, right, wrong: answered.length - right, total: list.length };
  }, [questions, picked]);

  if (!questions) {
    return (
      <div className="container-page py-20 text-center text-muted" role="status">
        Đang tải câu hỏi…
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="container-page py-16">
        <div className="card mx-auto max-w-md p-8 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600">
            <Icon name="check" size={28} />
          </div>
          <h1 className="mt-4 text-lg font-bold">{source === 'saved' ? 'Chưa lưu câu nào' : 'Chưa có câu nào làm sai'}</h1>
          <p className="mt-1 text-sm text-muted">
            {source === 'saved'
              ? 'Bấm biểu tượng đánh dấu ở góc câu hỏi để lưu lại những câu muốn xem lại.'
              : 'Câu bạn trả lời sai khi ôn tập hay thi thử sẽ được gom vào đây để luyện lại.'}
          </p>
          <a href="/on-tap" className="btn btn-primary mt-6">
            Bắt đầu ôn tập
          </a>
        </div>
      </div>
    );
  }

  if (isExam && submitted && !reviewing) {
    const criticalFailed = questions.some((q) => q.critical && picked[q.id] !== q.answer);
    const passed = !criticalFailed && stats.right >= exam!.passCount;
    return (
      <div className="container-page py-8">
        <div className="card mx-auto max-w-lg overflow-hidden">
          <div className={`p-8 text-center ${passed ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
            <div
              className={`mx-auto grid size-16 place-items-center rounded-2xl ${passed ? 'bg-emerald-500/20 text-emerald-600' : 'bg-red-500/20 text-red-600'}`}
            >
              <Icon name={passed ? 'trophy' : 'x'} size={30} />
            </div>
            <p className={`mt-4 text-sm font-semibold ${passed ? 'text-emerald-600' : 'text-red-600'}`}>
              {passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
            </p>
            <p className="mt-1 text-5xl font-bold tabular-nums">
              {stats.right}
              <span className="text-2xl text-muted">/{questions.length}</span>
            </p>
            <p className="mt-2 text-sm text-soft">
              Cần đúng {exam!.passCount} câu và không sai câu điểm liệt.
              {criticalFailed && <span className="block font-semibold text-red-600">Bạn đã sai câu điểm liệt.</span>}
            </p>
          </div>
          <div className="grid grid-cols-3 divide-x divide-line border-y border-line text-center">
            <Stat value={stats.right} label="Đúng" tone="text-emerald-600" />
            <Stat value={stats.wrong} label="Sai" tone="text-red-600" />
            <Stat value={questions.length - stats.answered} label="Bỏ trống" tone="text-soft" />
          </div>
          <div className="flex flex-col gap-2 p-5 sm:flex-row">
            <button
              type="button"
              className="btn btn-primary flex-1"
              onClick={() => {
                setReviewing(true);
                const firstWrong = questions.findIndex((q) => picked[q.id] !== q.answer);
                setIndex(firstWrong === -1 ? 0 : firstWrong);
              }}
            >
              <Icon name="eye" size={18} /> Xem lại bài làm
            </button>
            <a href={moreHref ?? backHref} className="btn btn-ghost flex-1">
              <Icon name="refresh" size={18} /> Làm đề khác
            </a>
          </div>
        </div>
      </div>
    );
  }

  const q = current!;
  const pickedNow = picked[q.id];
  const answeredNow = pickedNow !== undefined;
  const showNow = reveal || (instant && answeredNow);
  const progress = Math.round((stats.answered / stats.total) * 100);
  const lowTime = isExam && !submitted && remaining <= 60;

  const canSave = !isExam;
  const isSaved = saved.includes(q.id);

  return (
    <div className="container-page py-3 sm:py-6">
      {/* Top bar: back, class, logo (or timer in an exam), question counter */}
      <h1 className="sr-only">
        {title}
        {subtitle ? ` · ${subtitle}` : ''}
      </h1>
      <div className="flex items-center gap-2">
        <a href={backHref} className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-soft shadow-sm ring-1 ring-line hover:text-slate-900" aria-label="Quay lại">
          <Icon name="arrow-left" size={18} />
        </a>
        {badgeClass && (
          <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-full bg-brand-soft px-1.5 text-xs font-bold text-blue-600" title={`Hạng ${badgeClass}`}>
            {badgeClass}
          </span>
        )}
        <div className="flex min-w-0 flex-1 items-center justify-center">
          {isExam && !submitted ? (
            <div
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold tabular-nums ${lowTime ? 'bg-red-500/15 text-red-600' : 'bg-white text-slate-900 shadow-sm ring-1 ring-line'}`}
              role="timer"
              aria-label="Thời gian còn lại"
            >
              <Icon name="clock" size={16} />
              {formatTime(remaining)}
            </div>
          ) : (
            <a href="/" className="flex min-w-0 items-center gap-2 font-bold tracking-tight" aria-label="Ôn thi GPLX, về trang chủ">
              <img src="/icon-192.png" alt="" width="30" height="30" className="rounded-lg shadow-sm" />
              <span className="truncate">
                Ôn thi <span className="text-brand">GPLX</span>
              </span>
            </a>
          )}
        </div>
        <button
          type="button"
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-bold tabular-nums shadow-sm ring-1 ring-line hover:bg-raised"
          onClick={() => setGridOpen(true)}
          aria-label="Danh sách câu hỏi"
        >
          <span>
            <span className="text-blue-600">{index + 1}</span>
            <span className="text-xs font-semibold text-muted">/{questions.length}</span>
          </span>
          <Icon name="grid" size={15} className="text-blue-600" />
        </button>
        {!isExam && (
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-blue-600 shadow-sm ring-1 ring-line hover:bg-raised"
            onClick={() => (stats.answered > 0 ? setConfirmRestart(true) : restart())}
            aria-label="Làm lại từ đầu"
            title="Làm lại từ đầu"
          >
            <Icon name="refresh" size={18} />
          </button>
        )}
        {isExam && !submitted && (
          <button type="button" className="btn btn-primary shrink-0 px-3.5 py-2 text-sm" onClick={() => setConfirmSubmit(true)}>
            Nộp bài
          </button>
        )}
        {reviewing && (
          <button type="button" className="btn btn-ghost shrink-0 px-3.5 py-2 text-sm" onClick={() => setReviewing(false)}>
            Kết quả
          </button>
        )}
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-line/70">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
      </div>

      {resumedExam && !submitted && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-brand-soft px-4 py-2.5 text-sm text-blue-700" role="status">
          <span>Đang làm tiếp bài dở lần trước.</span>
          <button type="button" className="shrink-0 font-semibold underline" onClick={restartExam}>
            Làm lại đề
          </button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-4 sm:mt-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Question */}
        <article className="min-w-0 sm:card sm:p-6">
          {canSave && (
            <div className="mb-3 flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-blue-700">{q.chapter}</span>
              <button
                type="button"
                onClick={() => toggleSaved(q.id)}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Bỏ lưu câu này' : 'Lưu câu này để ôn lại'}
                title={isSaved ? 'Bỏ lưu câu này' : 'Lưu câu này để ôn lại'}
                className={`grid size-8 shrink-0 place-items-center rounded-full transition ${isSaved ? 'bg-amber-400/20 text-amber-600' : 'text-muted hover:bg-raised hover:text-slate-900'}`}
              >
                <Icon name="bookmark" size={17} className={isSaved ? 'fill-current' : ''} />
              </button>
            </div>
          )}
          <h2 className="text-[15px] font-medium leading-relaxed sm:text-base">
            <span className="mr-1.5 inline-block -translate-y-px rounded-md bg-brand px-2 py-0.5 align-middle text-xs font-bold text-white">Câu {index + 1}</span>
            {q.critical && (
              <span className="mr-1.5 inline-block -translate-y-px rounded-md bg-red-500/15 px-2 py-0.5 align-middle text-xs font-semibold text-red-600">Điểm liệt</span>
            )}
            {q.text}
          </h2>
          {q.image && (
            <img
              src={q.image}
              alt={`Hình minh họa câu ${q.id}`}
              className="mx-auto mt-3 block max-h-72 w-auto max-w-full rounded-2xl border border-line bg-white object-contain"
            />
          )}

          <ul className="mt-3 space-y-2.5">
            {q.options.map((option, i) => {
              const isPicked = pickedNow === i;
              const isAnswer = q.answer === i;
              let tone = 'border-line bg-white hover:border-brand/50';
              let badge = 'bg-raised text-soft';
              if (showNow && answeredNow && isAnswer) {
                tone = 'border-emerald-500/60 bg-emerald-50';
                badge = 'bg-emerald-500 text-white';
              } else if (showNow && isPicked && !isAnswer) {
                tone = 'border-red-500/60 bg-red-50';
                badge = 'bg-red-500 text-white';
              } else if (reveal && reviewing && isAnswer) {
                tone = 'border-emerald-500/60 bg-emerald-50';
                badge = 'bg-emerald-500 text-white';
              } else if (isPicked) {
                tone = 'border-brand bg-blue-50';
                badge = 'bg-brand text-white';
              }
              const locked = ((!isExam || instant) && answeredNow) || submitted;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => choose(i)}
                    disabled={locked && !isPicked && !(showNow && isAnswer)}
                    aria-pressed={isPicked}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm font-normal leading-relaxed shadow-sm shadow-slate-900/[0.03] transition disabled:opacity-60 sm:text-[15px] ${tone} ${locked ? 'cursor-default' : ''}`}
                  >
                    <span className={`grid size-6 shrink-0 place-items-center rounded-md text-xs font-bold ${badge}`}>{i + 1}</span>
                    <span>{option}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {showNow && (answeredNow || reviewing) && q.hint && (
            <div className="mt-4 rounded-2xl border border-line border-l-4 border-l-brand bg-white p-4 text-sm leading-relaxed text-soft shadow-sm">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-600">
                <Icon name="bulb" size={15} /> Giải thích
              </p>
              <p className="font-medium text-slate-800">{q.hint}</p>
              <p className="mt-2 text-xs text-muted">
                Đáp án đúng: <b className="text-emerald-600">{q.answer + 1}</b>
              </p>
            </div>
          )}

          {/* Bottom bar: fixed on phones, inline on larger screens */}
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 bg-gradient-to-t from-ink via-ink/95 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6 sm:static sm:mt-6 sm:border-t sm:border-line sm:bg-none sm:px-0 sm:pb-0 sm:pt-5">
            <button type="button" className="btn btn-ghost min-w-[96px] disabled:opacity-50" onClick={() => go(index - 1)} disabled={index === 0}>
              <Icon name="arrow-left" size={16} /> Trước
            </button>
            {!isExam && (
              <a href="/" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-soft shadow-md ring-1 ring-line hover:text-slate-900" aria-label="Trang chủ">
                <Icon name="home" size={18} />
              </a>
            )}
            {index < questions.length - 1 ? (
              <button type="button" className="btn btn-primary min-w-[120px] px-6" onClick={() => go(index + 1)}>
                Tiếp <Icon name="arrow-right" size={16} />
              </button>
            ) : isExam && !submitted ? (
              <button type="button" className="btn btn-primary min-w-[120px] px-6" onClick={() => setConfirmSubmit(true)}>
                Nộp bài
              </button>
            ) : (
              <a href={backHref} className="btn btn-primary min-w-[120px] px-6">
                Xong <Icon name="check" size={16} />
              </a>
            )}
          </div>
        </article>

        {/* Question grid: sidebar on desktop, bottom sheet on mobile */}
        <aside
          className={`${gridOpen ? 'fixed inset-0 z-50 flex items-end bg-slate-900/50 lg:static lg:block lg:bg-transparent' : 'hidden lg:block'}`}
          onClick={(e) => e.target === e.currentTarget && setGridOpen(false)}
        >
          <div className="card max-h-[75dvh] w-full overflow-hidden rounded-b-none p-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:rounded-b-3xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Danh sách câu hỏi</p>
              <span className="chip">{questions.length} câu</span>
              <button type="button" className="lg:hidden" onClick={() => setGridOpen(false)} aria-label="Đóng">
                <Icon name="x" size={20} />
              </button>
            </div>
            <div className="-mx-1.5 mt-1.5 grid max-h-[45dvh] grid-cols-6 gap-1.5 overflow-y-auto p-1.5 sm:grid-cols-8 lg:max-h-[50dvh] lg:grid-cols-5">
              {questions.map((item, i) => {
                const s = statusOf(item);
                const tone =
                  s === 'right'
                    ? 'bg-emerald-500/20 text-emerald-700 border-emerald-500/40'
                    : s === 'wrong'
                      ? 'bg-red-500/20 text-red-700 border-red-500/40'
                      : s === 'picked'
                        ? 'bg-brand-soft text-blue-700 border-brand/40'
                        : 'bg-raised/60 text-soft border-line';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(i)}
                    className={`relative aspect-square rounded-full border text-xs font-semibold tabular-nums transition hover:brightness-125 ${tone} ${i === index ? 'ring-2 ring-brand ring-offset-2 ring-offset-surface' : ''}`}
                    aria-label={`Câu ${i + 1}`}
                    aria-current={i === index}
                  >
                    {i + 1}
                    {item.critical && <span className="absolute right-0 top-0 size-2 rounded-full bg-red-500 ring-2 ring-surface" />}
                  </button>
                );
              })}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs text-muted">
              {reveal ? (
                <>
                  <Legend className="bg-emerald-500/40" label={`Đúng (${stats.right})`} />
                  <Legend className="bg-red-500/40" label={`Sai (${stats.wrong})`} />
                </>
              ) : (
                <Legend className="bg-brand/50" label={`Đã chọn (${stats.answered})`} />
              )}
              <Legend className="bg-raised" label={`Chưa làm (${stats.total - stats.answered})`} />
              <Legend className="bg-red-400" round label="Câu điểm liệt" />
            </ul>
            {isExam && !submitted && (
              <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => setConfirmSubmit(true)}>
                Nộp bài
              </button>
            )}
            {!isExam && stats.answered > 0 && (
              <button type="button" className="btn btn-ghost mt-4 w-full" onClick={() => setConfirmRestart(true)}>
                <Icon name="refresh" size={16} /> Làm lại từ đầu
              </button>
            )}
          </div>
        </aside>
      </div>

      {confirmRestart && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setConfirmRestart(false)}
        >
          <div className="card w-full max-w-sm p-6 text-center">
            <h2 className="text-lg font-bold">Làm lại từ đầu?</h2>
            <p className="mt-2 text-sm text-muted">
              Xóa {stats.answered} câu đã trả lời trong phần này và quay về câu 1.
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => setConfirmRestart(false)}>
                Hủy
              </button>
              <button type="button" className="btn btn-primary flex-1" onClick={restart}>
                Làm lại
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="card w-full max-w-sm p-6 text-center">
            <h2 className="text-lg font-bold">Nộp bài?</h2>
            <p className="mt-2 text-sm text-muted">
              Bạn đã làm {stats.answered}/{stats.total} câu
              {stats.answered < stats.total && `, còn ${stats.total - stats.answered} câu bỏ trống`}.
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => setConfirmSubmit(false)}>
                Làm tiếp
              </button>
              <button type="button" className="btn btn-primary flex-1" onClick={submit}>
                Nộp bài
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const Stat = ({ value, label, tone }: { value: number; label: string; tone: string }) => (
  <div className="py-4">
    <p className={`text-xl font-bold tabular-nums ${tone}`}>{value}</p>
    <p className="text-xs text-muted">{label}</p>
  </div>
);

const Legend = ({ className, label, round }: { className: string; label: string; round?: boolean }) => (
  <li className="flex items-center gap-2">
    <span className={`${round ? 'size-2 rounded-full' : 'size-3 rounded'} ${className}`} />
    {label}
  </li>
);
