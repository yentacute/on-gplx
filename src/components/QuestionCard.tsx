import { Check, X } from '@/components/ui/icons';
import { useState } from 'react';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import { CriticalNotice } from '@/components/CriticalNotice';
import { Card, Txt } from '@/components/ui';
import { QUESTION_IMAGES } from '@/data/questionImages';
import type { Question } from '@/types';

type Props = {
  question: Question;
  /** Position shown on the "Câu N" chip. */
  number: number;
  selected?: number;
  showAnswer: boolean;
  onSelect: (index: number) => void;
};

const IMAGE_GAP = 8;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';

const optionState = (index: number, { selected, showAnswer, question }: Props): OptionState => {
  if (showAnswer && index === question.answer) return 'correct';
  if (showAnswer && index === selected) return 'wrong';
  if (index === selected) return 'selected';
  return 'idle';
};

const ROW: Record<OptionState, string> = {
  idle: 'border-slate-200 bg-white',
  selected: 'border-primary bg-primary-soft shadow-card',
  correct: 'border-success bg-green-50',
  wrong: 'border-danger bg-red-50',
};

const LETTER_BOX: Record<OptionState, string> = {
  idle: 'bg-slate-100',
  selected: 'bg-primary',
  correct: 'bg-success',
  wrong: 'bg-danger',
};

// State is shown by color only for the answer text: a weight change would re-wrap the lines.
const TEXT: Record<OptionState, string> = {
  idle: 'text-ink',
  selected: 'text-blue-900',
  correct: 'text-green-900',
  wrong: 'text-red-900',
};

const BADGE: Partial<Record<OptionState, { bg: string; icon: typeof Check }>> = {
  selected: { bg: 'bg-primary', icon: Check },
  correct: { bg: 'bg-success', icon: Check },
  wrong: { bg: 'bg-danger', icon: X },
};

/** Question text and pictures in a card, then the answers as lettered rows. */
export const QuestionCard = (props: Props) => {
  const { question, number, showAnswer, onSelect } = props;
  const { height: screenHeight } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const images = question.images ?? [];
  // Keep images to about a third of the screen so the options stay visible.
  const maxImageHeight = Math.min(300, Math.round(0.33 * screenHeight));

  return (
    <View className="gap-3">
      <Card className="gap-2.5 px-4 pb-4 pt-3.5">
        <View className="flex-row flex-wrap gap-1.5">
          <View className="rounded-lg bg-primary-light px-2 py-1">
            <Txt className="text-xs font-semibold text-primary-dark">Câu {number}</Txt>
          </View>
          {question.isCritical ? <CriticalNotice /> : null}
        </View>
        <Txt className="text-base font-semibold">{question.text}</Txt>
        {images.length > 0 ? (
          <View
            className="flex-row items-center justify-center gap-2"
            onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
          >
            {rowWidth > 0
              ? images.map((key) => {
                  const image = QUESTION_IMAGES[key];
                  if (!image) return null;
                  const slotWidth = (rowWidth - IMAGE_GAP * (images.length - 1)) / images.length;
                  const height = Math.min(slotWidth / image.aspectRatio, maxImageHeight);
                  return (
                    <Image
                      key={key}
                      source={image.source}
                      resizeMode="contain"
                      style={{ width: Math.floor(height * image.aspectRatio), height: Math.floor(height) }}
                      className="rounded-xl"
                    />
                  );
                })
              : null}
          </View>
        ) : null}
      </Card>

      <View className="gap-2">
        {question.options.map((option, i) => {
          const state = optionState(i, props);
          const badge = BADGE[state];
          return (
            <Pressable
              key={i}
              disabled={showAnswer}
              onPress={() => onSelect(i)}
              accessibilityRole="radio"
              accessibilityState={{ checked: i === props.selected }}
              className={`min-h-[48px] flex-row items-center gap-3 rounded-[14px] border-[1.5px] py-2 pl-2 pr-3 ${ROW[state]}`}
            >
              <View className={`h-8 w-8 items-center justify-center rounded-[10px] ${LETTER_BOX[state]}`}>
                <Txt className={`text-sm font-semibold ${state === 'idle' ? 'text-slate-700' : 'text-white'}`}>
                  {LETTERS[i]}
                </Txt>
              </View>
              <View className="flex-1">
                <Txt className={`text-base ${state === 'correct' || state === 'selected' ? 'font-semibold' : ''} ${TEXT[state]}`}>
                  {option}
                </Txt>
                {state === 'wrong' ? <Txt className="text-xs text-red-700">Bạn đã chọn</Txt> : null}
              </View>
              {badge ? (
                <View className={`h-6 w-6 items-center justify-center rounded-full ${badge.bg}`}>
                  <badge.icon size={14} color="#ffffff" strokeWidth={3} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {showAnswer && question.explanation ? (
        <Card className="p-3.5">
          <Txt className="text-sm leading-[21px] text-slate-600">
            <Txt className="text-sm font-semibold">Giải thích: </Txt>
            {question.explanation}
          </Txt>
        </Card>
      ) : null}
    </View>
  );
};
