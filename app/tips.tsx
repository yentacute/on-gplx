import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Eye,
  Flag,
  Gauge,
  Layers,
  Lightbulb,
  type LucideIcon,
  Play,
  Route,
  ShieldAlert,
  Signpost,
  Target,
  Zap,
} from '@/components/ui/icons';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Card, IconBox, Txt } from '@/components/ui';
import { TIP_SECTIONS } from '@/data/tips';
import { routeMetadata } from '@/seo/pages';
import type { Tip, TipPoint, TipSection, TipStat } from '@/types';

/** Lucide icon for each tip section (the data still names Ionicons for older screens). */
const SECTION_ICON: Record<string, LucideIcon> = {
  principle: Zap,
  options: BookOpen,
  critical: ShieldAlert,
  signs: Signpost,
  situations: Route,
  numbers: Gauge,
};

const STEP_ICONS: LucideIcon[] = [BookOpen, Layers, CircleCheck, Lightbulb, Target, Flag, Eye];

const iconFor = (section: TipSection) => SECTION_ICON[section.id] ?? Lightbulb;

const SectionChip = ({ section, active, onPress }: { section: TipSection; active: boolean; onPress: () => void }) => {
  const Icon = iconFor(section);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      className={`h-10 flex-row items-center gap-1.5 rounded-full px-3.5 ${
        active ? 'bg-primary shadow-primary' : 'border border-slate-200 bg-white'
      }`}
    >
      <Icon size={16} color={active ? '#ffffff' : '#334155'} strokeWidth={2.2} />
      <Txt className={`text-sm ${active ? 'font-semibold text-white' : 'font-medium text-slate-700'}`}>{section.short}</Txt>
    </Pressable>
  );
};

/** "Bước 1 · Đọc kỹ câu hỏi, chú ý…" → title "Đọc kỹ câu hỏi", detail "Chú ý…". */
const splitPoint = (text: string) => {
  const body = text.replace(/^Bước \d+\s*·\s*/, '');
  const colon = body.indexOf(':');
  const cut = colon > 0 && colon < 48 ? colon : body.search(/[,;] /);
  if (cut <= 0 || cut > 60) return { title: body, detail: '' };
  const detail = body.slice(cut + 1).trim();
  return { title: body.slice(0, cut).trim(), detail: detail.charAt(0).toUpperCase() + detail.slice(1) };
};

const stepLook = (point: TipPoint, index: number): { icon: LucideIcon; color: string; box: string } => {
  if (point.kind === 'do') return { icon: CircleCheck, color: '#16a34a', box: 'bg-green-100' };
  if (point.kind === 'dont') return { icon: CircleX, color: '#dc2626', box: 'bg-red-100' };
  return { icon: STEP_ICONS[index % STEP_ICONS.length] ?? Lightbulb, color: '#2563eb', box: 'bg-primary-light' };
};

/** One numbered step: number on a dashed line, icon, title and detail. */
const Step = ({ point, index, last }: { point: TipPoint; index: number; last: boolean }) => {
  const { title, detail } = splitPoint(point.text);
  const look = stepLook(point, index);
  return (
    <View className={`flex-row items-center gap-3 py-2.5 ${last ? '' : 'border-b border-slate-100'}`}>
      {last ? null : <View className="absolute bottom-[-14px] left-[11px] top-[38px] border-l-2 border-dashed border-blue-200" />}
      <View className="h-6 w-6 items-center justify-center rounded-full bg-primary-light">
        <Txt className="text-xs font-semibold text-primary-dark">{index + 1}</Txt>
      </View>
      <IconBox icon={look.icon} color={look.color} className={`h-10 w-10 rounded-xl ${look.box}`} />
      <View className="flex-1 gap-0.5">
        <Txt className="text-sm font-semibold">{title}</Txt>
        {detail ? <Txt className="text-xs leading-[18px] text-slate-500">{detail}</Txt> : null}
      </View>
    </View>
  );
};

const StatBar = ({ stat }: { stat: TipStat }) => (
  <View className="gap-1">
    <View className="flex-row items-baseline justify-between gap-2">
      <Txt className="flex-1 text-xs text-slate-600">{stat.label}</Txt>
      <Txt className="text-sm font-semibold text-primary">{stat.value}%</Txt>
    </View>
    <View className="h-2 overflow-hidden rounded-full bg-white">
      <View className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(stat.value, 2)}%` }} />
      {stat.chance !== undefined ? (
        <View className="absolute bottom-0 top-0 w-0.5 bg-slate-600" style={{ left: `${stat.chance}%` }} />
      ) : null}
    </View>
    <Txt className="text-xs text-slate-500">
      {stat.detail}
      {stat.chance !== undefined ? ` · ngẫu nhiên ≈ ${stat.chance}%` : ''}
    </Txt>
  </View>
);

type TipCardProps = {
  tip: Tip;
  section: TipSection;
  onToggle: () => void;
  onPractice: (questionIds: number[]) => void;
};

/** The open tip: gradient header with the takeaway, numbered steps, statistics and a practice button. */
const OpenTip = ({ tip, onToggle, onPractice }: TipCardProps) => (
  <Card className="p-2 pb-3.5">
    <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: true }}>
      <View className="overflow-hidden rounded-[14px]">
        <LinearGradient
          colors={['#eff6ff', '#dbeafe']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <View className="flex-row items-center gap-2 py-3 pl-3.5 pr-3">
          <View className="flex-1 gap-1">
            <Txt className="text-xl font-semibold">{tip.title}</Txt>
            <Txt className="text-sm text-slate-600">{tip.takeaway}</Txt>
          </View>
          <View className="items-center gap-1">
            <ClipboardCheck size={52} color="#3b82f6" strokeWidth={1.5} />
            <ChevronUp size={18} color="#64748b" strokeWidth={2.5} />
          </View>
        </View>
      </View>
    </Pressable>
    {tip.points ? (
      <View className="px-2 pt-1">
        {tip.points.map((point, i) => (
          <Step key={point.text} point={point} index={i} last={i === (tip.points?.length ?? 0) - 1} />
        ))}
      </View>
    ) : null}
    {tip.stats ? (
      <View className="mx-1.5 mt-2 gap-3 rounded-xl bg-primary-soft p-3">
        {tip.stats.map((stat) => (
          <StatBar key={stat.label} stat={stat} />
        ))}
      </View>
    ) : null}
    {tip.questions ? (
      <View className="mx-1.5 mt-3">
        <Button icon={Play} label={`Luyện ngay ${tip.questions.length} câu với mẹo này`} onPress={() => onPractice(tip.questions ?? [])} />
      </View>
    ) : null}
  </Card>
);

const ClosedTip = ({ tip, section, onToggle }: TipCardProps) => (
  <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: false }} className="active:scale-[0.98]">
    <Card className="flex-row items-center gap-3 px-4 py-3.5">
      <IconBox icon={iconFor(section)} color="#2563eb" className="h-10 w-10 rounded-xl bg-primary-light" />
      <Txt className="flex-1 text-base font-semibold">{tip.title}</Txt>
      <ChevronDown size={20} color="#64748b" strokeWidth={2.5} />
    </Card>
  </Pressable>
);

const firstTipTitle = (sectionId: string) => TIP_SECTIONS.find((s) => s.id === sectionId)?.tips[0]?.title ?? null;

const TipsScreen = () => {
  const router = useRouter();
  const [sectionId, setSectionId] = useState(TIP_SECTIONS[0]?.id ?? '');
  const [openTitle, setOpenTitle] = useState<string | null>(firstTipTitle(sectionId));
  const section = TIP_SECTIONS.find((s) => s.id === sectionId) ?? TIP_SECTIONS[0];

  const selectSection = (id: string) => {
    setSectionId(id);
    setOpenTitle(firstTipTitle(id));
  };

  const practice = (questionIds: number[]) =>
    router.push({ pathname: '/quiz', params: { mode: 'practice', ids: questionIds.join(',') } });

  if (!section) return null;

  return (
    <View className="flex-1 bg-page">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="grow-0"
        contentContainerClassName="gap-2 px-[18px] pb-2.5 pt-1"
      >
        {TIP_SECTIONS.map((s) => (
          <SectionChip key={s.id} section={s} active={s.id === sectionId} onPress={() => selectSection(s.id)} />
        ))}
      </ScrollView>
      <ScrollView key={section.id} contentContainerClassName="gap-3 px-[18px] pb-8 pt-1">
        <Txt className="text-sm text-slate-500">
          {section.title} · {section.summary}
        </Txt>
        {section.tips.map((tip) => {
          const props = {
            tip,
            section,
            onToggle: () => setOpenTitle((current) => (current === tip.title ? null : tip.title)),
            onPractice: practice,
          };
          return openTitle === tip.title ? <OpenTip key={tip.title} {...props} /> : <ClosedTip key={tip.title} {...props} />;
        })}
        <Txt className="px-2 text-center text-xs leading-5 text-slate-400">
          Tỉ lệ đếm trên 600 câu trong app, chỉ là xu hướng. Vạch xám trên thanh là mức đúng nếu chọn ngẫu nhiên.
        </Txt>
      </ScrollView>
    </View>
  );
};

export const generateMetadata = routeMetadata('/tips');

export default TipsScreen;
