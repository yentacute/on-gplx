import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { formatTime } from '@/lib/exam';

type Props = {
  current: number;
  total: number;
  answered: number;
  /** Seconds left; only set during an exam. */
  timeLeft?: number;
};

const LOW_TIME_SEC = 120;

export const QuizProgress = ({ current, total, answered, timeLeft }: Props) => {
  const percent = Math.round((current / total) * 100);
  const barColor = current === total ? '#16a34a' : '#2563eb';
  const timeColor = timeLeft !== undefined && timeLeft <= LOW_TIME_SEC ? '#dc2626' : '#334155';

  return (
    <View className="gap-2.5 border-b border-slate-200 bg-white px-4 py-3.5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-baseline gap-1">
          <Text className="text-xl font-bold" style={{ color: barColor }}>
            {current}
          </Text>
          <Text className="text-sm text-slate-400">/ {total} câu</Text>
          <Text className="ml-1 text-sm text-slate-500">· đã làm {answered}</Text>
        </View>
        {timeLeft !== undefined ? (
          <View
            className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
            style={{ backgroundColor: `${timeColor}14` }}
          >
            <Ionicons name="time-outline" size={16} color={timeColor} />
            <Text className="text-sm font-bold" style={{ color: timeColor, fontVariant: ['tabular-nums'] }}>
              {formatTime(timeLeft)}
            </Text>
          </View>
        ) : (
          <Text className="text-base font-bold" style={{ color: barColor }}>
            {percent}%
          </Text>
        )}
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-slate-200">
        <View className="h-2 rounded-full" style={{ width: `${percent}%`, backgroundColor: barColor }} />
      </View>
    </View>
  );
};
