import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { TIP_SECTIONS } from '@/data/tips';
import { routeMetadata } from '@/seo/pages';
import { useSettings } from '@/store/settings';
import type { Tip, TipPoint, TipSection, TipStat } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const POINT_ICONS: Partial<Record<NonNullable<TipPoint['kind']>, { name: IconName; color: string }>> = {
  do: { name: 'checkmark-circle', color: '#16a34a' },
  dont: { name: 'close-circle', color: '#dc2626' },
};

const SectionTab = ({ section, active, onPress }: { section: TipSection; active: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} hitSlop={6} className="active:opacity-70">
    <Text className={'text-[14px] ' + (active ? 'font-semibold text-primary' : 'text-slate-500')}>{section.short}</Text>
  </Pressable>
);

/** Icon and tint for each lesson card, cycled by position. */
const LESSON_STYLES: { icon: IconName; color: string }[] = [
  { icon: 'list-outline', color: '#2563eb' },
  { icon: 'bar-chart', color: '#d97706' },
  { icon: 'shield-outline', color: '#dc2626' },
  { icon: 'eye-outline', color: '#7c3aed' },
  { icon: 'flash-outline', color: '#0891b2' },
  { icon: 'ribbon-outline', color: '#16a34a' },
];

const tipKey = (sectionId: string, index: number) => `${sectionId}:${index}`;

/** Rough reading time: about 120 words a minute, at least one minute. */
const readMinutes = (tip: Tip) => {
  const text = [tip.title, tip.takeaway, ...(tip.points ?? []).map((p) => p.text), ...(tip.stats ?? []).map((s) => s.label)].join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).length / 120) + 1);
};

const twoDigits = (n: number) => String(n).padStart(2, '0');

const StatBar = ({ stat, color }: { stat: TipStat; color: string }) => (
  <View className="gap-1">
    <View className="flex-row items-baseline justify-between gap-2">
      <Text className="flex-1 text-xs text-slate-600">{stat.label}</Text>
      <Text className="text-[14px] font-semibold" style={{ color }}>
        {stat.value}%
      </Text>
    </View>
    <View className="h-2 overflow-hidden rounded-full bg-white/70">
      <View className="h-2 rounded-full" style={{ width: `${Math.max(stat.value, 2)}%`, backgroundColor: color }} />
      {stat.chance !== undefined ? (
        <View
          style={{ position: 'absolute', left: `${stat.chance}%`, top: 0, bottom: 0, width: 2, backgroundColor: '#475569' }}
        />
      ) : null}
    </View>
    <Text className="text-2xs text-slate-500">
      {stat.detail}
      {stat.chance !== undefined ? ` · ngẫu nhiên ≈ ${stat.chance}%` : ''}
    </Text>
  </View>
);

/** Splits "Bước 1 · Label: detail" style text into a bold title and a lighter detail line. */
const splitPoint = (text: string) => {
  const plain = text.replace(/^(Bước\s*)?\d+\s*·\s*/, '');
  const colon = plain.indexOf(':');
  if (colon > 0 && colon < 40) return { title: plain.slice(0, colon), detail: plain.slice(colon + 1).trim() };
  const arrow = plain.indexOf('→');
  if (arrow > 0 && arrow < 60) return { title: plain.slice(arrow + 1).trim(), detail: plain.slice(0, arrow).trim() };
  return { title: null, detail: plain };
};

const StepRow = ({ point, step, color, last }: { point: TipPoint; step: number; color: string; last: boolean }) => {
  const icon = point.kind ? POINT_ICONS[point.kind] : undefined;
  const { title, detail } = splitPoint(point.text);
  return (
    <View className="flex-row gap-3">
      <View className="items-center">
        {icon ? (
          <Ionicons name={icon.name} size={22} color={icon.color} />
        ) : (
          <View className="h-[22px] w-[22px] items-center justify-center rounded-full" style={{ backgroundColor: `${color}1a` }}>
            <Text className="text-xs font-semibold" style={{ color }}>
              {step}
            </Text>
          </View>
        )}
        {last ? null : <View className="my-1 w-px flex-1 bg-slate-200" />}
      </View>
      <View className={'flex-1 gap-0.5 ' + (last ? '' : 'pb-3')}>
        {title ? <Text className="text-[14px] font-semibold text-slate-900">{title}</Text> : null}
        <Text className={'text-[14px] leading-5 ' + (title ? 'text-slate-500' : 'text-slate-700')}>{detail}</Text>
      </View>
    </View>
  );
};

type LessonCardProps = {
  tip: Tip;
  index: number;
  open: boolean;
  next: boolean;
  onToggle: () => void;
  onPractice: (questionIds: number[]) => void;
};

/** One lesson: tinted icon, "Bài 0N · N phút", title and takeaway; opens in place to show the details. */
const LessonCard = ({ tip, index, open, next, onToggle, onPractice }: LessonCardProps) => {
  const style = LESSON_STYLES[index % LESSON_STYLES.length] ?? LESSON_STYLES[0];
  const color = style?.color ?? '#2563eb';
  return (
    <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Pressable onPress={onToggle} className="active:opacity-80" accessibilityState={{ expanded: open }}>
        <View className="flex-row items-center gap-3 p-3.5">
          <View className="h-14 w-14 items-center justify-center rounded-xl" style={{ backgroundColor: `${color}1a` }}>
            <Ionicons name={style?.icon ?? 'list-outline'} size={26} color={color} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-[14px] text-slate-500">
              Bài {twoDigits(index + 1)} · {readMinutes(tip)} phút
            </Text>
            <Text className="text-[16px] font-semibold leading-[22px] text-slate-900">{tip.title}</Text>
            <Text className="text-[14px] text-slate-500" numberOfLines={open ? undefined : 1}>
              {tip.takeaway}
            </Text>
          </View>
          <Ionicons name={open ? 'chevron-up' : 'chevron-forward'} size={20} color="#94a3b8" />
        </View>
      </Pressable>
      {open ? (
        <View className="mx-3.5 gap-3 border-t border-slate-100 pb-3.5 pt-3.5">
          {tip.stats ? (
            <View className="gap-3 rounded-xl p-3" style={{ backgroundColor: `${color}0d` }}>
              {tip.stats.map((stat) => (
                <StatBar key={stat.label} stat={stat} color={color} />
              ))}
            </View>
          ) : null}
          {tip.points ? (
            <View>
              {tip.points.map((point, i) => (
                <StepRow key={point.text} point={point} step={i + 1} color={color} last={i === (tip.points?.length ?? 0) - 1} />
              ))}
            </View>
          ) : null}
          {tip.questions ? (
            <Pressable onPress={() => onPractice(tip.questions ?? [])} className="active:opacity-80">
              <View className="flex-row items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5">
                <Text className="flex-1 text-xs text-slate-500" numberOfLines={1}>
                  Câu {tip.questions.join(', ')}
                </Text>
                <View className="flex-row items-center gap-1">
                  <Text className="text-[14px] font-semibold text-primary">Luyện {tip.questions.length} câu</Text>
                  <Ionicons name="chevron-forward" size={16} color="#2563eb" />
                </View>
              </View>
            </Pressable>
          ) : null}
        </View>
      ) : next ? (
        <Pressable onPress={onToggle} className="active:opacity-70">
          <View className="mx-3.5 flex-row items-center justify-between border-t border-slate-100 py-3.5">
            <Text className="text-[14px] font-semibold text-primary">Tiếp tục học</Text>
            <Ionicons name="arrow-forward" size={16} color="#2563eb" />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
};

const TipsScreen = () => {
  const router = useRouter();
  const readTips = useSettings((st) => st.readTips);
  const markTipRead = useSettings((st) => st.markTipRead);
  const [sectionId, setSectionId] = useState(TIP_SECTIONS[0]?.id ?? '');
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const section = TIP_SECTIONS.find((s) => s.id === sectionId) ?? TIP_SECTIONS[0];

  const selectSection = (id: string) => {
    setSectionId(id);
    setOpenIndex(null);
  };

  const practice = (questionIds: number[]) =>
    router.push({ pathname: '/quiz', params: { mode: 'practice', ids: questionIds.join(',') } });

  if (!section) return null;

  const read = new Set(readTips);
  const doneCount = section.tips.filter((_, i) => read.has(tipKey(section.id, i))).length;
  const nextIndex = section.tips.findIndex((_, i) => !read.has(tipKey(section.id, i)));
  const toggle = (index: number) => {
    markTipRead(tipKey(section.id, index));
    setOpenIndex((current) => (current === index ? null : index));
  };

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="gap-4 p-4 pb-8">
      <View className="gap-3 overflow-hidden rounded-2xl bg-primary p-4">
        <View className="flex-row items-center gap-3">
          <View className="flex-1 gap-1.5">
            <Text className="text-xs font-medium uppercase tracking-wide text-blue-100">Học thông minh hơn</Text>
            <Text className="text-[22px] font-semibold leading-[28px] text-white">Mẹo nhỏ, nhớ lâu.</Text>
            <Text className="text-[14px] leading-5 text-blue-100">Hệ thống kiến thức trọng tâm cho kỳ thi GPLX.</Text>
          </View>
          <View className="h-20 w-20 items-center justify-center rounded-full bg-white/15">
            <Ionicons name="school" size={42} color="#ffffff" />
          </View>
        </View>
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs text-blue-100">Tiến độ của bạn</Text>
            <Text className="text-xs font-semibold text-white">
              {doneCount}/{section.tips.length} bài
            </Text>
          </View>
          <View className="h-1.5 overflow-hidden rounded-full bg-white/20">
            <View
              className="h-full rounded-full bg-white"
              style={{ width: `${Math.round((doneCount / Math.max(section.tips.length, 1)) * 100)}%` }}
            />
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4" accessibilityRole="tablist">
        {TIP_SECTIONS.map((s) => (
          <SectionTab key={s.id} section={s} active={s.id === section.id} onPress={() => selectSection(s.id)} />
        ))}
      </ScrollView>

      <Text className="text-[17px] font-semibold text-slate-900">Bài học của bạn</Text>
      <View className="gap-3">
        {section.tips.map((tip, index) => (
          <LessonCard
            key={tip.title}
            tip={tip}
            index={index}
            open={openIndex === index}
            next={index === nextIndex}
            onToggle={() => toggle(index)}
            onPractice={practice}
          />
        ))}
      </View>
      {section.tips.some((t) => t.stats) ? (
        <Text className="px-2 text-center text-xs leading-5 text-slate-400">
          Tỉ lệ đếm trên 600 câu trong app, chỉ là xu hướng. Vạch xám trên thanh là mức đúng nếu chọn ngẫu nhiên.
        </Text>
      ) : null}
    </ScrollView>
  );
};

export const generateMetadata = routeMetadata('/tips');

export default TipsScreen;
