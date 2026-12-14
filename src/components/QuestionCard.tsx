import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { QUESTION_IMAGES } from '@/data/questionImages';
import { INTER } from '@/theme/inter';
import type { Question } from '@/types';

type Props = {
  question: Question;
  selected?: number;
  showAnswer: boolean;
  onSelect: (index: number) => void;
};

const IMAGE_GAP = 8;
/** One step above the 15px body-small size: easier to read without crowding the screen. */
const ANSWER_FONT_SIZE = 16;

const optionClass = (index: number, { selected, showAnswer, question }: Props) => {
  if (showAnswer && index === question.answer) return 'border-success bg-green-50';
  if (showAnswer && index === selected) return 'border-danger bg-red-50';
  if (index === selected) return 'border-primary bg-primary-light';
  return 'border-slate-200 bg-white';
};

// State is shown by color only: changing weight on select would widen the text and re-wrap lines.
const optionTextClass = (index: number, { selected, showAnswer, question }: Props) => {
  if (showAnswer && index === question.answer) return 'text-green-800';
  if (showAnswer && index === selected) return 'text-red-800';
  if (index === selected) return 'text-primary-dark';
  return 'text-slate-800';
};

export const QuestionCard = (props: Props) => {
  const { question, showAnswer, onSelect } = props;
  const { height: screenHeight } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const images = question.images ?? [];
  // Keep images to about a third of the screen so the options stay visible.
  const maxImageHeight = Math.min(300, Math.round(0.33 * screenHeight));

  return (
    <View className="gap-3 rounded-2xl bg-white p-3.5">
      {question.isCritical ? (
        <View
          className="absolute right-3 top-3"
          accessible
          accessibilityLabel="Câu điểm liệt: trả lời sai là trượt, dù đủ điểm"
        >
          <Ionicons name="star" size={20} color="#dc2626" />
        </View>
      ) : null}
      <Text className={'text-base font-semibold text-slate-900' + (question.isCritical ? ' pr-6' : '')}>{question.text}</Text>
      {images.length > 0 ? (
        <View
          className="flex-row items-center justify-center"
          style={{ gap: IMAGE_GAP }}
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
      <View className="gap-3">
      {question.options.map((option, i) => (
        <Pressable
          key={i}
          disabled={showAnswer}
          onPress={() => onSelect(i)}
          className={`rounded-xl border px-3 py-3 ${optionClass(i, props)}`}
        >
          <Text
            style={{ fontFamily: INTER.medium, fontSize: ANSWER_FONT_SIZE, lineHeight: 23 }}
            className={`font-medium ${optionTextClass(i, props)}`}
          >
            <Text style={{ fontFamily: INTER.semibold }} className="font-semibold">
              {i + 1}.{' '}
            </Text>
            {option}
          </Text>
        </Pressable>
      ))}
      </View>
      {showAnswer && question.explanation ? (
        <Text
          style={{ fontFamily: INTER.regular, fontSize: ANSWER_FONT_SIZE, lineHeight: 23 }}
          className="font-normal text-slate-600"
        >
          <Text style={{ fontFamily: INTER.semibold }} className="font-semibold text-slate-800">
            Giải thích:{' '}
          </Text>
          {question.explanation}
        </Text>
      ) : null}
    </View>
  );
};
