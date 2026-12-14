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
  /** Shown inside the picked option while it waits to be graded. */
  onConfirm?: () => void;
};

const IMAGE_GAP = 8;
/** Android body size (16px): two steps under the 18px question so the question stays the focus. */
const ANSWER_FONT_SIZE = 16;

const optionClass = (index: number, { selected, showAnswer, question }: Props) => {
  if (showAnswer && index === question.answer) return 'border border-success bg-green-50 px-3.5 py-3.5';
  if (showAnswer && index === selected) return 'border border-danger bg-red-50 px-3.5 py-3.5';
  // 2px ring with 1px less padding, so the text doesn't shift when picked.
  if (index === selected) return 'border-2 border-primary-dark bg-white px-[13px] py-[13px]';
  return 'border border-slate-200 bg-white px-3.5 py-3.5';
};

// Picking is shown by color only, so lines don't re-wrap on tap; only the revealed correct answer turns medium weight.
const optionTextClass = (index: number, { selected, showAnswer, question }: Props) => {
  if (showAnswer && index === question.answer) return 'text-green-800';
  if (showAnswer && index === selected) return 'text-red-800';
  return 'text-slate-900';
};

const isRevealedCorrect = (index: number, { showAnswer, question }: Props) => showAnswer && index === question.answer;

/** Number circle: outlined by default, filled with the state color once chosen or revealed. */
const badgeClass = (index: number, { selected, showAnswer, question }: Props) => {
  if (showAnswer && index === question.answer) return 'border-success bg-success';
  if (showAnswer && index === selected) return 'border-danger bg-danger';
  if (index === selected) return 'border-primary-dark bg-primary-dark';
  return 'border-slate-900 bg-white';
};

const isBadgeFilled = (index: number, { selected, showAnswer, question }: Props) =>
  index === selected || (showAnswer && index === question.answer);

export const QuestionCard = (props: Props) => {
  const { question, showAnswer, onSelect, onConfirm } = props;
  const { height: screenHeight } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const images = question.images ?? [];
  // Keep images to about a third of the screen so the options stay visible.
  const maxImageHeight = Math.min(300, Math.round(0.33 * screenHeight));

  return (
    <View className="gap-3 rounded-2xl bg-white p-3.5">
      {question.isCritical ? (
        <View className="-mb-1 flex-row items-center gap-1">
          <Ionicons name="star" size={14} color="#dc2626" />
          <Text className="text-sm font-semibold text-danger">Câu điểm liệt</Text>
        </View>
      ) : null}
      <Text style={{ fontFamily: INTER.medium }} className="text-[18px] font-medium leading-[26px] text-slate-900">
        {question.text}
      </Text>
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
      <View className="gap-3.5">
      {question.options.map((option, i) => (
        <Pressable
          key={i}
          disabled={showAnswer}
          onPress={() => onSelect(i)}
          className={`gap-3 rounded-xl ${optionClass(i, props)}`}
        >
          <View className="flex-row items-center gap-3">
            <View className={`h-8 w-8 items-center justify-center rounded-full border ${badgeClass(i, props)}`}>
              <Text
                style={{ fontFamily: INTER.semibold, fontSize: 15, lineHeight: 18, textAlign: 'center' }}
                className={`font-semibold ${isBadgeFilled(i, props) ? 'text-white' : 'text-slate-900'}`}
              >
                {i + 1}
              </Text>
            </View>
            <Text
              style={{
                fontFamily: isRevealedCorrect(i, props) ? INTER.medium : INTER.regular,
                fontSize: ANSWER_FONT_SIZE,
                lineHeight: 26,
                letterSpacing: 0.2,
              }}
              className={`flex-1 ${isRevealedCorrect(i, props) ? 'font-medium' : 'font-normal'} ${optionTextClass(i, props)}`}
            >
              {option}
            </Text>
          </View>
          {onConfirm && i === props.selected ? (
            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel="Xác nhận đáp án"
              className="flex-row items-center gap-1.5 self-end rounded-lg bg-primary-dark px-4 py-2 active:opacity-80"
            >
              <Ionicons name="checkmark" size={18} color="#fff" />
              <Text style={{ fontFamily: INTER.semibold }} className="text-sm font-semibold text-white">
                Xác nhận
              </Text>
            </Pressable>
          ) : null}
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
