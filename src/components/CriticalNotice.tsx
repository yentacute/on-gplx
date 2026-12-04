import { TriangleAlert } from '@/components/ui/icons';
import { View } from 'react-native';
import { Txt } from '@/components/ui';

/** Warns that a question is "điểm liệt": answering it wrong fails the exam regardless of score. */
export const CriticalNotice = () => (
  <View accessibilityRole="alert" className="flex-row items-center gap-1 self-start rounded-lg bg-red-100 px-2 py-1">
    <TriangleAlert size={14} color="#b91c1c" strokeWidth={2.5} />
    <Txt className="text-xs font-semibold text-red-700">Điểm liệt · sai là trượt</Txt>
  </View>
);
