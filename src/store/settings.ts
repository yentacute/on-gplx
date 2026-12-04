import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { classHasQuestions } from '@/data';
import type { ExamDraft, ExamHistoryEntry, ExamReveal, ExamScore, ExamVersion, LicenseClassId } from '@/types';

type SettingsData = {
  licenseClass: LicenseClassId;
  version: ExamVersion;
  wrongIds: number[];
  examReveal: ExamReveal;
  /** Best score per fixed exam, keyed by fixedExamKey(). */
  examScores: Record<string, ExamScore>;
  /** Unfinished exams the user saved to continue later. */
  examDrafts: Record<string, ExamDraft>;
  /** Every question answered at least once, for study progress. */
  answeredIds: number[];
  /** Finished exams, newest first (kept to the last 20). */
  examHistory: ExamHistoryEntry[];
  /** Questions the learner bookmarked ("Đánh dấu") to look at again. */
  bookmarkIds: number[];
};

type SettingsActions = {
  setLicenseClass: (licenseClass: LicenseClassId) => void;
  setVersion: (version: ExamVersion) => void;
  setExamReveal: (reveal: ExamReveal) => void;
  saveExamScore: (examKey: string, score: ExamScore) => void;
  saveExamDraft: (examKey: string, draft: ExamDraft) => void;
  clearExamDraft: (examKey: string) => void;
  addWrong: (ids: number[]) => void;
  markAnswered: (ids: number[]) => void;
  addExamHistory: (entry: ExamHistoryEntry) => void;
  toggleBookmark: (id: number) => void;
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
  answeredIds: [],
  examHistory: [],
  bookmarkIds: [],
};

const HISTORY_LIMIT = 20;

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
      markAnswered: (ids) =>
        set((state) => {
          const known = new Set(state.answeredIds);
          const added = ids.filter((id) => !known.has(id));
          return added.length > 0 ? { answeredIds: [...state.answeredIds, ...added] } : {};
        }),
      addExamHistory: (entry) =>
        set((state) => ({ examHistory: [entry, ...state.examHistory].slice(0, HISTORY_LIMIT) })),
      toggleBookmark: (id) =>
        set((state) => ({
          bookmarkIds: state.bookmarkIds.includes(id)
            ? state.bookmarkIds.filter((b) => b !== id)
            : [...state.bookmarkIds, id],
        })),
      removeWrong: (ids) => set((state) => ({ wrongIds: state.wrongIds.filter((id) => !ids.includes(id)) })),
      reset: () => set(DEFAULTS),
    }),
    {
      name: 'gplx-settings',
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
