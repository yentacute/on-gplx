import { Lightbulb } from '@/components/ui/icons';
import { Pressable, View } from 'react-native';
import { Txt } from '@/components/ui';
import { getHint } from '@/lib/hint';
import type { Question } from '@/types';

type Props = {
  question: Question;
  answered: boolean;
  /** False during an exam that only reveals answers at the end. */
  allowMemo?: boolean;
  open: boolean;
  onToggle: () => void;
};

const MemoCard = ({ memo }: { memo: string }) => (
  <View className="flex-row gap-2.5 rounded-[14px] border border-amber-200 bg-amber-50 px-3.5 py-3">
    <Lightbulb size={20} color="#b45309" strokeWidth={2} />
    <Txt className="flex-1 text-sm leading-[21px] text-amber-950">
      <Txt className="text-sm font-semibold text-amber-950">Mẹo: </Txt>
      {memo}
    </Txt>
  </View>
);

export const HintBox = ({ question, answered, allowMemo = true, open, onToggle }: Props) => {
  const { memo } = getHint(question);
  if (!allowMemo || !memo) return null;
  if (answered) return <MemoCard memo={memo} />;

  return (
    <View className="gap-2">
      <Pressable
        onPress={onToggle}
        className="h-10 flex-row items-center justify-center gap-2 self-start rounded-full border border-amber-300 bg-amber-50 px-4"
      >
        <Lightbulb size={18} color="#d97706" strokeWidth={2} />
        <Txt className="text-sm font-semibold text-amber-800">{open ? 'Ẩn gợi ý' : 'Gợi ý'}</Txt>
      </Pressable>
      {open ? <MemoCard memo={memo} /> : null}
    </View>
  );
};
