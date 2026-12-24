import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { QUESTION_IMAGES } from '@/data/questionImages';
import { FONT } from '@/theme/font';
import type { Question } from '@/types';

type Props = {
  question: Question;
  selected?: number;
  showAnswer: boolean;
  onSelect: (index: number) => void;
  /** Shown inside the picked option while it waits to be graded. */
  onConfirm?: () => void;
  /** "Câu tiếp" in the correct-answer banner; left out on the last question. */
  onNext?: () => void;
};

// Tailwind green-800, for icons; classes use green-800 directly.
const CORRECT_GREEN = '#166534';

const IMAGE_GAP = 8;
const ANSWER_FONT_SIZE = 16;
const EXPLANATION_FONT_SIZE = 16;

type OptionState = 'idle' | 'picked' | 'correct' | 'wrong';

const optionState = (index: number, { selected, showAnswer, question }: Props): OptionState => {
  if (showAnswer && index === question.answer) return 'correct';
  if (showAnswer && index === selected) return 'wrong';
  return index === selected ? 'picked' : 'idle';
};

type OptionStyle = {
  box: string;
  badge: string;
  badgeText: string;
  text: string;
  icon?: { name: 'checkmark-circle' | 'close-circle'; color: string };
};

// Answers are rows split by divider lines; only a picked or graded answer gets a box.
// The box's border sits on the row's padding edge, in line with the question text and the idle badges.
const OPTION_STYLES: Record<OptionState, OptionStyle> = {
  idle: {
    box: 'border-y border-transparent py-2',
    badge: 'border-[1.5px] border-[#26282b]',
    badgeText: 'text-[#26282b]',
    text: 'text-[#44484f]',
  },
  picked: {
    box: 'border border-navy px-2 py-2',
    badge: 'border-[1.5px] border-navy bg-navy',
    badgeText: 'text-white',
    text: 'text-[#44484f]',
  },
  correct: {
    box: 'border border-green-800 bg-green-50 px-2 py-2',
    badge: 'border-[1.5px] border-transparent bg-green-100',
    badgeText: 'text-green-800',
    text: 'text-green-800',
    icon: { name: 'checkmark-circle', color: CORRECT_GREEN },
  },
  wrong: {
    box: 'border border-danger bg-red-50 px-2 py-2',
    badge: 'border-[1.5px] border-transparent bg-red-100',
    badgeText: 'text-red-800',
    text: 'text-red-800',
    icon: { name: 'close-circle', color: '#dc2626' },
  },
};

export const QuestionCard = (props: Props) => {
  const { question, showAnswer, onSelect, onConfirm, onNext } = props;
  const { height: screenHeight } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const images = question.images ?? [];
  // Keep images to about a third of the screen so the options stay visible.
  const maxImageHeight = Math.min(300, Math.round(0.33 * screenHeight));

  return (
    <View className="gap-3 rounded-2xl bg-white px-2 py-3.5">
      {question.isCritical ? (
        <View className="-mb-1 flex-row items-center gap-1">
          <Ionicons name="star" size={14} color="#dc2626" />
          <Text className="text-sm font-semibold text-danger">Câu điểm liệt</Text>
        </View>
      ) : null}
      <Text style={{ fontFamily: FONT.medium }} className="text-[17px] font-medium leading-[26px] text-[#000]">
        Câu {question.id}: {question.text}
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
      {/* mt-1 on top of the card's gap-3 gives 16px between the question and its options. */}
      <View className="mt-1 gap-3.5">
      {showAnswer && props.selected === question.answer ? (
        <View className="flex-row items-center gap-2.5 rounded-xl bg-green-100 px-3 py-2.5">
          <Ionicons name="checkmark-circle" size={22} color={CORRECT_GREEN} />
          {/* No font-medium class: the family already carries the weight, and an extra fontWeight
              makes Android render wider than it measured, clipping the last word. */}
          <Text style={{ fontFamily: FONT.medium }} className="flex-1 text-[15px] text-green-800">
            Chính xác!
          </Text>
          {onNext ? (
            <Pressable
              onPress={onNext}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Câu tiếp"
              className="shrink-0 flex-row items-center gap-1 active:opacity-60"
            >
              <Text numberOfLines={1} style={{ fontFamily: FONT.medium }} className="text-[15px] text-green-800">
                Câu tiếp
              </Text>
              <Ionicons name="arrow-forward" size={20} color={CORRECT_GREEN} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {/* -mx-2 runs the divider lines to the card's edges. */}
      <View className="-mx-2 border-b border-[#c9ccd4]">
        {question.options.map((option, i) => {
          const state = optionState(i, props);
          const style = OPTION_STYLES[state];
          return (
            <Pressable
              key={i}
              disabled={showAnswer}
              onPress={() => onSelect(i)}
              className="border-t border-[#c9ccd4] px-2 py-2"
            >
              <View className={`gap-3 rounded-xl ${style.box}`}>
                <View className="flex-row items-center gap-3">
                  <View className={`h-[30px] w-[30px] items-center justify-center rounded-full ${style.badge}`}>
                    <Text
                      style={{ fontFamily: FONT.semibold, fontSize: 15, lineHeight: 18, textAlign: 'center' }}
                      className={style.badgeText}
                    >
                      {i + 1}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontFamily: state === 'correct' ? FONT.medium : FONT.regular,
                      fontSize: ANSWER_FONT_SIZE,
                      lineHeight: 25,
                    }}
                    className={`flex-1 ${style.text}`}
                  >
                    {option}
                  </Text>
                  {style.icon ? <Ionicons name={style.icon.name} size={28} color={style.icon.color} /> : null}
                </View>
                {onConfirm && i === props.selected ? (
                  <Pressable
                    onPress={onConfirm}
                    accessibilityRole="button"
                    accessibilityLabel="Xác nhận đáp án"
                    className="flex-row items-center gap-1.5 self-end rounded-lg bg-navy px-4 py-2 active:opacity-80"
                  >
                    <Ionicons name="checkmark" size={18} color="#fff" />
                    <Text style={{ fontFamily: FONT.semibold }} className="text-sm text-white">
                      Xác nhận
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      </View>
      {showAnswer && question.explanation ? (
        <Text
          style={{ fontFamily: FONT.regular, fontSize: EXPLANATION_FONT_SIZE, lineHeight: 24 }}
          className="font-normal text-slate-600"
        >
          <Text style={{ fontFamily: FONT.semibold }} className="font-semibold text-slate-800">
            Giải thích:{' '}
          </Text>
          {question.explanation}
        </Text>
      ) : null}
    </View>
  );
};
