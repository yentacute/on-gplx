import type { LucideIcon } from '@/components/ui/icons';
import { View } from 'react-native';
import { Txt } from '@/components/ui';

export type QuizStat = { icon: LucideIcon; color: string; value: string; label: string };

type Props = {
  current: number;
  total: number;
  /** Question ids answered so far, by position: green segments. */
  answeredAt: boolean[];
  stats: QuizStat[];
};

/** Short quizzes show one segment per question; long ones a single bar. */
const MAX_SEGMENTS = 45;

/** Segmented progress with "12/30", then a light-blue strip of three figures. */
export const QuizProgress = ({ current, total, answeredAt, stats }: Props) => (
  <View className="gap-3">
    <View className="flex-row items-center gap-2.5">
      {total <= MAX_SEGMENTS ? (
        <View
          className="flex-1 flex-row gap-0.5"
          role="progressbar"
          aria-valuenow={current}
          aria-valuemin={1}
          aria-valuemax={total}
        >
          {Array.from({ length: total }, (_, i) => (
            <View
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                i === current - 1 ? 'bg-primary' : answeredAt[i] ? 'bg-green-500' : 'bg-slate-200'
              }`}
            />
          ))}
        </View>
      ) : (
        <View className="h-1.5 flex-1 flex-row overflow-hidden rounded-full bg-slate-200" role="progressbar">
          <View className="bg-green-500" style={{ width: `${(answeredAt.filter(Boolean).length / total) * 100}%` }} />
        </View>
      )}
      <Txt className="text-xs font-semibold text-slate-700">
        {current}/{total}
      </Txt>
    </View>
    <View className="flex-row rounded-xl bg-primary-soft px-1 py-1.5">
      {stats.map(({ icon: Icon, color, value, label }, i) => (
        <View
          key={label}
          className={`flex-1 flex-row items-center justify-center gap-1.5 ${i < stats.length - 1 ? 'border-r border-blue-100' : ''}`}
        >
          <Icon size={18} color={color} strokeWidth={2} />
          <View>
            <Txt className="text-sm font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
              {value}
            </Txt>
            <Txt className="text-xs text-slate-500">{label}</Txt>
          </View>
        </View>
      ))}
    </View>
  </View>
);
