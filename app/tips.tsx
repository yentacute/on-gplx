import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { TIP_SECTIONS } from '@/data/tips';
import { routeMetadata } from '@/seo/pages';
import type { Tip, TipPoint, TipSection, TipStat } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const POINT_ICONS: Partial<Record<NonNullable<TipPoint['kind']>, { name: IconName; color: string }>> = {
  do: { name: 'checkmark-circle', color: '#16a34a' },
  dont: { name: 'close-circle', color: '#dc2626' },
};

const SectionTab = ({ section, active, onPress }: { section: TipSection; active: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} className="active:opacity-80">
    <View className="h-10 justify-center rounded-xl px-3.5" style={{ backgroundColor: active ? section.color : '#f1f5f9' }}>
      <Text className="text-sm font-semibold" style={{ color: active ? '#ffffff' : '#334155' }}>
        {section.short}
      </Text>
    </View>
  </Pressable>
);

const twoDigits = (n: number) => String(n).padStart(2, '0');

const StatBar = ({ stat, color }: { stat: TipStat; color: string }) => (
  <View className="gap-1">
    <View className="flex-row items-baseline justify-between gap-2">
      <Text className="flex-1 text-xs text-slate-600">{stat.label}</Text>
      <Text className="text-sm font-bold" style={{ color }}>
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
        {title ? <Text className="text-sm font-semibold text-slate-900">{title}</Text> : null}
        <Text className={'text-sm leading-5 ' + (title ? 'text-slate-500' : 'text-slate-700')}>{detail}</Text>
      </View>
    </View>
  );
};

const tipSubtitle = (tip: Tip) =>
  [tip.points?.length ? `${tip.points.length} ý cần nhớ` : null, tip.questions?.length ? `${tip.questions.length} câu luyện` : null]
    .filter(Boolean)
    .join(' · ') || 'Ghi nhớ nhanh';

type TipCardProps = {
  tip: Tip;
  index: number;
  color: string;
  open: boolean;
  onToggle: () => void;
  onPractice: (questionIds: number[]) => void;
};

const TipCard = ({ tip, index, color, open, onToggle, onPractice }: TipCardProps) => (
  <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <Pressable onPress={onToggle} className="active:opacity-80" accessibilityState={{ expanded: open }}>
      <View className="flex-row items-center gap-3 p-3.5">
        <View
          className="h-9 w-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: open ? color : '#f1f5f9' }}
        >
          <Text className="text-sm font-bold" style={{ color: open ? '#ffffff' : '#64748b' }}>
            {twoDigits(index + 1)}
          </Text>
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-slate-900">{tip.title}</Text>
          <Text className="text-sm text-slate-500">{tipSubtitle(tip)}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={open ? color : '#94a3b8'} />
      </View>
    </Pressable>
    {open ? (
      <View className="mx-3.5 gap-3 border-t border-slate-100 pb-3.5 pt-3.5">
        <View className="flex-row gap-2 rounded-xl bg-amber-50 p-3">
          <Ionicons name="bulb-outline" size={18} color="#d97706" />
          <View className="flex-1 gap-0.5">
            <Text className="text-xs font-bold uppercase text-amber-700">Ghi nhớ</Text>
            <Text className="text-sm leading-5 text-slate-700">{tip.takeaway}</Text>
          </View>
        </View>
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
                <Text className="text-sm font-semibold" style={{ color }}>
                  Luyện {tip.questions.length} câu
                </Text>
                <Ionicons name="chevron-forward" size={16} color={color} />
              </View>
            </View>
          </Pressable>
        ) : null}
      </View>
    ) : null}
  </View>
);

const firstTipTitle = (sectionId: string) =>
  TIP_SECTIONS.find((s) => s.id === sectionId)?.tips[0]?.title ?? null;

const TipsScreen = () => {
  const router = useRouter();
  const [sectionId, setSectionId] = useState(TIP_SECTIONS[0]?.id ?? '');
  const [openTitle, setOpenTitle] = useState<string | null>(firstTipTitle(sectionId));
  const sectionIndex = Math.max(0, TIP_SECTIONS.findIndex((s) => s.id === sectionId));
  const section = TIP_SECTIONS[sectionIndex];

  const selectSection = (id: string) => {
    setSectionId(id);
    setOpenTitle(firstTipTitle(id));
  };

  const practice = (questionIds: number[]) =>
    router.push({ pathname: '/quiz', params: { mode: 'practice', ids: questionIds.join(',') } });

  if (!section) return null;

  return (
    <View className="flex-1 bg-slate-50">
      <View className="border-b border-slate-100 bg-white">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 py-3">
          {TIP_SECTIONS.map((s) => (
            <SectionTab key={s.id} section={s} active={s.id === sectionId} onPress={() => selectSection(s.id)} />
          ))}
        </ScrollView>
      </View>
      <ScrollView key={section.id} contentContainerClassName="gap-3 p-4 pb-8">
        <View className="flex-row items-center gap-3 rounded-2xl p-4" style={{ backgroundColor: `${section.color}14` }}>
          <View className="flex-1 gap-1.5">
            <Text className="text-xs font-semibold uppercase tracking-wide" style={{ color: section.color }}>
              Chuyên đề {twoDigits(sectionIndex + 1)}
            </Text>
            <Text className="text-xl font-bold text-slate-900">{section.title}</Text>
            <Text className="text-sm leading-5 text-slate-600">{section.summary}</Text>
            <View className="mt-1 flex-row items-center gap-1">
              <Ionicons name="layers-outline" size={14} color={section.color} />
              <Text className="text-xs font-medium" style={{ color: section.color }}>
                {section.tips.length} nội dung cần nhớ
              </Text>
            </View>
          </View>
          <View className="h-20 w-20 items-center justify-center rounded-full bg-white/80">
            <View className="h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: section.color }}>
              <Ionicons name={section.icon as IconName} size={26} color="#ffffff" />
            </View>
          </View>
        </View>
        <View className="mt-1 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-slate-900">Nội dung chuyên đề</Text>
          <Text className="text-sm text-slate-500">{twoDigits(section.tips.length)} bài</Text>
        </View>
        {section.tips.map((tip, index) => (
          <TipCard
            key={tip.title}
            tip={tip}
            index={index}
            color={section.color}
            open={openTitle === tip.title}
            onToggle={() => setOpenTitle((current) => (current === tip.title ? null : tip.title))}
            onPractice={practice}
          />
        ))}
        <Text className="px-2 text-center text-xs leading-5 text-slate-400">
          Tỉ lệ đếm trên 600 câu trong app, chỉ là xu hướng. Vạch xám trên thanh là mức đúng nếu chọn ngẫu nhiên.
        </Text>
      </ScrollView>
    </View>
  );
};

export const generateMetadata = routeMetadata('/tips');

export default TipsScreen;
