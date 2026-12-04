import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, ImageOff, Layers, Play, Target } from 'lucide-react-native';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, IconBox, ProgressBar, Txt } from '@/components/ui';
import { SIGN_IMAGES } from '@/data/signImages';
import type { TrafficSign } from '@/types';

/** The chapter that holds the sign questions. */
const SIGNS_CHAPTER = 'Chương V. Báo hiệu đường bộ';

type Props = {
  sign: TrafficSign | null;
  groupLabel: string;
  /** Position of the sign inside its group, 1-based. */
  position: number;
  groupSize: number;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
};

/** Full-screen sign detail: picture and name on a light card, meaning, practice link, previous / next. */
export const SignDetailModal = ({ sign, groupLabel, position, groupSize, onPrev, onNext, onClose }: Props) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const image = sign?.image ? SIGN_IMAGES[sign.image] : undefined;

  const practice = () => {
    onClose();
    router.push({ pathname: '/quiz', params: { mode: 'practice', category: SIGNS_CHAPTER } });
  };

  return (
    <Modal visible={sign !== null} animationType="slide" onRequestClose={onClose}>
      {sign ? (
        <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
          <View className="h-14 flex-row items-center px-1.5">
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
              className="h-11 w-11 items-center justify-center"
            >
              <ChevronLeft size={26} color="#1e293b" strokeWidth={2.5} />
            </Pressable>
            <Txt role="heading" aria-level={1} className="flex-1 text-center text-lg font-semibold">
              Chi tiết biển báo
            </Txt>
            <View className="w-11" />
          </View>

          <ScrollView contentContainerClassName="gap-3 px-[18px] pb-6 pt-0.5">
            <View className="overflow-hidden rounded-[20px] border border-blue-100">
              <LinearGradient
                colors={['#ffffff', '#eff6ff', '#dbeafe']}
                locations={[0, 0.45, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
              />
              <View className="min-h-[124px] flex-row items-center gap-3 px-3.5 py-4">
                <View className="h-[92px] w-[92px] items-center justify-center">
                  {image ? (
                    <Image source={image} resizeMode="contain" style={{ width: 92, height: 92 }} />
                  ) : (
                    <ImageOff size={48} color="#cbd5e1" strokeWidth={1.5} />
                  )}
                </View>
                <View className="flex-1 gap-2">
                  <View className="flex-row flex-wrap gap-1.5">
                    {sign.group === 'vachke' ? null : (
                      <View className="rounded-lg bg-primary-light px-2 py-1">
                        <Txt className="text-xs font-semibold text-primary-dark">{sign.id}</Txt>
                      </View>
                    )}
                    <View className="rounded-lg bg-amber-100 px-2 py-1">
                      <Txt className="text-xs font-medium text-amber-700">{groupLabel}</Txt>
                    </View>
                  </View>
                  <Txt className="text-xl font-semibold">{sign.name}</Txt>
                </View>
              </View>
            </View>

            <Card className="flex-row gap-3 px-4 py-3.5">
              <Target size={24} color="#2563eb" strokeWidth={2} />
              <View className="flex-1 gap-1">
                <Txt className="text-base font-semibold">Ý nghĩa</Txt>
                <Txt className="text-sm leading-[21px] text-slate-700">{sign.meaning || sign.name}</Txt>
              </View>
            </Card>

            <View className="flex-row gap-3 rounded-2xl bg-primary-soft px-4 py-3.5">
              <Layers size={24} color="#2563eb" strokeWidth={2} />
              <View className="flex-1 gap-1">
                <Txt className="text-base font-semibold">Thuộc nhóm</Txt>
                <Txt className="text-sm text-slate-700">
                  {groupLabel} · biển thứ {position}/{groupSize}
                </Txt>
              </View>
            </View>

            <View className="flex-row items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
              <IconBox icon={Target} color="#ea580c" className="h-10 w-10 rounded-full bg-orange-100" />
              <View className="flex-1">
                <Txt className="text-base font-semibold">Luyện tập ngay</Txt>
                <Txt className="text-xs text-slate-500">Câu hỏi biển báo trong chương V</Txt>
              </View>
              <Pressable
                onPress={practice}
                className="h-9 flex-row items-center gap-1.5 rounded-full bg-primary px-3.5 active:opacity-90"
              >
                <Play size={14} color="#ffffff" strokeWidth={2.5} />
                <Txt className="text-sm font-semibold text-white">Luyện tập</Txt>
              </Pressable>
            </View>
          </ScrollView>

          <View
            className="flex-row items-center gap-3 rounded-t-[22px] bg-white px-[18px] pt-3 shadow-bar"
            style={{ paddingBottom: Math.max(insets.bottom, 12) + 8 }}
          >
            <Button className="flex-1" pill variant="outline" icon={ChevronLeft} label="Biển trước" disabled={!onPrev} onPress={onPrev} />
            <View className="w-[72px] items-center gap-1.5">
              <Txt className="text-sm font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
                {position} / {groupSize}
              </Txt>
              <ProgressBar value={groupSize ? position / groupSize : 0} className="h-[5px] w-full bg-slate-200" />
            </View>
            <Button className="flex-1" pill label="Biển sau" trailingIcon={ChevronRight} disabled={!onNext} onPress={onNext} />
          </View>
        </View>
      ) : null}
    </Modal>
  );
};
