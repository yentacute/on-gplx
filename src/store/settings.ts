import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { classHasQuestions } from '@/data';
import type { ExamDraft, ExamReveal, ExamScore, ExamVersion, LicenseClassId } from '@/types';

type SettingsData = {
  licenseClass: LicenseClassId;
  version: ExamVersion;
  wrongIds: number[];
  examReveal: ExamReveal;
  /** Best score per fixed exam, keyed by fixedExamKey(). */
  examScores: Record<string, ExamScore>;
  /** Unfinished exams the user saved to continue later. */
  examDrafts: Record<string, ExamDraft>;
  /** Every question answered at least once, for the study progress on the home screen. */
  answeredIds: number[];
  /** Last option picked per question id, so practice reopens with earlier answers in place. */
  pickedAnswers: Record<number, number>;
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
  /** Saves the option picked for each question id and counts those questions as answered. */
  savePicks: (picks: Record<number, number>) => void;
  /** Forgets that these questions were answered, e.g. when practice restarts from the beginning. */
  unmarkAnswered: (ids: number[]) => void;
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
  answeredIds: [],
  pickedAnswers: {},
  readTips: [],
};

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
      savePicks: (picks) =>
        set((state) => ({
          answeredIds: Array.from(new Set([...state.answeredIds, ...Object.keys(picks).map(Number)])),
          pickedAnswers: { ...state.pickedAnswers, ...picks },
        })),
      unmarkAnswered: (ids) =>
        set((state) => {
          const drop = new Set(ids);
          return {
            answeredIds: state.answeredIds.filter((id) => !drop.has(id)),
            pickedAnswers: Object.fromEntries(
              Object.entries(state.pickedAnswers).filter(([id]) => !drop.has(Number(id))),
            ),
          };
        }),
      markTipRead: (key) => set((state) => (state.readTips.includes(key) ? {} : { readTips: [...state.readTips, key] })),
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
