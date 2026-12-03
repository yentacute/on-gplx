// Exam layout for classes with an official blueprint (motorbike A1, A, B1). Kept free of the question
// bank import so the Quiz island can use it without shipping the data. Mirrors makeBlueprintExam in
// ../../../src/lib/exam.ts so fixed exams match the app.
import type { ExamBlueprintPart, Question } from './types';

const chapterNumeral = (chapter: string) => chapter.match(/^Chương ([IVX]+)\./)?.[1] ?? '';

const shuffle = <T,>(items: readonly T[], random: () => number): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
};

/** Each part takes its count from its chapters (or from the câu điểm liệt), in order. */
export const blueprintExam = (pool: Question[], parts: ExamBlueprintPart[], random: () => number = Math.random) =>
  parts.flatMap((part) =>
    shuffle(
      pool.filter((q) =>
        part.critical ? q.critical : !q.critical && (part.chapters ?? []).includes(chapterNumeral(q.chapter)),
      ),
      random,
    ).slice(0, part.count),
  );

/** Marks only the class's own câu điểm liệt as critical, when the class has its own list. */
export const withClassCritical = (questions: Question[], criticalIds?: number[]): Question[] => {
  if (!criticalIds) return questions;
  const critical = new Set(criticalIds);
  return questions.map((q) => ({ ...q, critical: critical.has(q.id) }));
};
