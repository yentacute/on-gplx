import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { classHasQuestions } from '@/data';
import type { ExamDraft, ExamReveal, ExamScore, ExamVersion, LicenseClassId, PracticeSection, SectionAnswers } from '@/types';

type SettingsData = {
  licenseClass: LicenseClassId;
  version: ExamVersion;
  wrongIds: number[];
  examReveal: ExamReveal;
  /** Best score per fixed exam, keyed by fixedExamKey(). */
  examScores: Record<string, ExamScore>;
  /** Unfinished exams the user saved to continue later. */
  examDrafts: Record<string, ExamDraft>;
  /** Answers per practice section, so each one reopens where the learner left it. */
  practiceAnswers: Partial<Record<PracticeSection, SectionAnswers>>;
  /** Memory-tip lessons opened at least once, keyed by tipKey(). */
  readTips: string[];
};

type SettingsActions = {
  setLicenseClass: (licenseClass: LicenseClassId) => void;
  setVersion: (version: ExamVersion) => void;
  setExamReveal: (reveal: ExamReveal) => void;
  saveExamScore: (examKey: string, score: ExamScore) => void;
  saveExamDraft: (examKey: string, draft: ExamDraft) => void;
  clearExamDraft: (examKey: string) => void;
  addWrong: (ids: number[]) => void;
  savePracticeAnswer: (section: PracticeSection, questionId: number, choice: number) => void;
  /** Forgets a section's answers to these questions, when it restarts from the beginning. */
  clearPracticeAnswers: (section: PracticeSection, ids: number[]) => void;
  markTipRead: (key: string) => void;
  removeWrong: (ids: number[]) => void;
  reset: () => void;
};

const DEFAULTS: SettingsData = {
  licenseClass: 'B',
  version: 'new',
  wrongIds: [],
  examReveal: 'end',
  examScores: {},
  examDrafts: {},
  practiceAnswers: {},
  readTips: [],
};

/** Before version 1 all sections shared one list of answered questions; it carries over to the 600-question section. */
type SettingsV0 = Partial<SettingsData> & { answeredIds?: number[]; pickedAnswers?: Record<number, number> };

const migrateV0 = ({ answeredIds = [], pickedAnswers = {}, ...rest }: SettingsV0): Partial<SettingsData> => ({
  ...rest,
  practiceAnswers: { all: { ...Object.fromEntries(answeredIds.map((id) => [id, null])), ...pickedAnswers } },
});

/** Keeps a new score only if it is better than the saved one (passing beats failing, then more correct). */
const isBetterScore = (next: ExamScore, previous?: ExamScore) =>
  !previous ||
  (next.passed && !previous.passed) ||
  (next.passed === previous.passed && next.correct > previous.correct);

export const useSettings = create<SettingsData & SettingsActions>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setLicenseClass: (licenseClass) => set({ licenseClass }),
      setVersion: (version) => set({ version }),
      setExamReveal: (examReveal) => set({ examReveal }),
      saveExamScore: (examKey, score) =>
        set((state) =>
          isBetterScore(score, state.examScores[examKey])
            ? { examScores: { ...state.examScores, [examKey]: score } }
            : {},
        ),
      saveExamDraft: (examKey, draft) => set((state) => ({ examDrafts: { ...state.examDrafts, [examKey]: draft } })),
      clearExamDraft: (examKey) =>
        set((state) => {
          const { [examKey]: _removed, ...rest } = state.examDrafts;
          return { examDrafts: rest };
        }),
      addWrong: (ids) => set((state) => ({ wrongIds: Array.from(new Set([...state.wrongIds, ...ids])) })),
      savePracticeAnswer: (section, questionId, choice) =>
        set((state) => ({
          practiceAnswers: {
            ...state.practiceAnswers,
            [section]: { ...state.practiceAnswers[section], [questionId]: choice },
          },
        })),
      clearPracticeAnswers: (section, ids) =>
        set((state) => {
          const drop = new Set(ids);
          const kept = Object.entries(state.practiceAnswers[section] ?? {}).filter(([id]) => !drop.has(Number(id)));
          return { practiceAnswers: { ...state.practiceAnswers, [section]: Object.fromEntries(kept) } };
        }),
      markTipRead: (key) => set((state) => (state.readTips.includes(key) ? {} : { readTips: [...state.readTips, key] })),
      removeWrong: (ids) => set((state) => ({ wrongIds: state.wrongIds.filter((id) => !ids.includes(id)) })),
      reset: () => set(DEFAULTS),
    }),
    {
      name: 'gplx-settings',
      version: 1,
      migrate: (persisted, version) => (version === 0 ? migrateV0(persisted as SettingsV0) : persisted),
      storage: createJSONStorage(() => AsyncStorage),
      // A saved class with no bundled questions yet (motorbike classes) falls back to B.
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<SettingsData>) };
        return classHasQuestions(merged.licenseClass) ? merged : { ...merged, licenseClass: DEFAULTS.licenseClass };
      },
    },
  ),
);

/** True once the persisted settings have been loaded from storage. */
export const useSettingsHydrated = () =>
  useSyncExternalStore(
    useSettings.persist.onFinishHydration,
    useSettings.persist.hasHydrated,
    // Static web rendering: storage is never read on the server.
    () => false,
  );
