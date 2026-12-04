import { Car, HeartHandshake, type LucideIcon, Route, Scale, TrafficCone, Wrench } from '@/components/ui/icons';

export type ChapterStyle = {
  icon: LucideIcon;
  /** Icon / bar color. */
  color: string;
  /** Background class of the icon box. */
  bg: string;
  /** Fill class of the progress bar. */
  fill: string;
  /** Short title for list rows. */
  short: string;
};

/** Look of each chapter (Chương I–VI) on the practice tab, matched by the chapter number. */
const BY_CHAPTER: Record<string, ChapterStyle> = {
  I: { icon: Scale, color: '#2563eb', bg: 'bg-primary-light', fill: 'bg-primary', short: 'Quy định chung, quy tắc giao thông' },
  II: { icon: HeartHandshake, color: '#16a34a', bg: 'bg-green-100', fill: 'bg-green-600', short: 'Văn hóa, đạo đức người lái xe' },
  III: { icon: Car, color: '#7c3aed', bg: 'bg-violet-100', fill: 'bg-violet-600', short: 'Kỹ thuật lái xe' },
  IV: { icon: Wrench, color: '#ea580c', bg: 'bg-orange-100', fill: 'bg-orange-500', short: 'Cấu tạo và sửa chữa' },
  V: { icon: TrafficCone, color: '#d97706', bg: 'bg-amber-100', fill: 'bg-amber-500', short: 'Báo hiệu đường bộ' },
  VI: { icon: Route, color: '#4f46e5', bg: 'bg-indigo-100', fill: 'bg-indigo-600', short: 'Sa hình, xử lý tình huống' },
};

export const chapterStyle = (category: string): ChapterStyle => {
  const roman = category.match(/^Chương ([IVX]+)/)?.[1] ?? 'I';
  return BY_CHAPTER[roman] ?? BY_CHAPTER.I!;
};
