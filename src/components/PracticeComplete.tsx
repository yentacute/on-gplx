import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { AppButton } from './AppButton';

type Props = {
  /** What was practiced, e.g. "60 câu điểm liệt"; finishes the sentence "Bạn đã hoàn thành ôn …". */
  subject: string;
  onBack: () => void;
};

/** Shown once every question of a practice set has been answered. Practice is not graded. */
export const PracticeComplete = ({ subject, onBack }: Props) => (
  <View className="items-center gap-3 rounded-3xl border border-slate-200 bg-white px-5 pb-5 pt-8">
    <View className="h-24 w-24 items-center justify-center rounded-full bg-amber-100">
      <Ionicons name="trophy" size={54} color="#f59e0b" />
    </View>
    <Text className="text-center text-2xl font-bold text-slate-900">Chúc mừng bạn!</Text>
    <Text className="text-center text-base leading-6 text-slate-600">Bạn đã hoàn thành ôn {subject}.</Text>
    <View className="mt-2 w-full">
      <AppButton label="Quay lại" icon="arrow-back" onPress={onBack} />
    </View>
  </View>
);
