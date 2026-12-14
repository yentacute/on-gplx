import { Ionicons } from '@expo/vector-icons';
import { type Href, Link } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { CLASS_IMAGES } from '@/data/classImages';
import { LANDING_CLASSES } from '@/seo/catalog';
import { paths } from '@/seo/slugs';
import type { LicenseClassId } from '@/types';

type ClassCard = { id: LicenseClassId; name: string; highlight: string; note: string };
type GroupId = 'moto' | 'car' | 'trailer';

const GROUPS: { id: GroupId; label: string; cards: ClassCard[] }[] = [
  {
    id: 'moto',
    label: 'Mô tô',
    cards: [
      { id: 'A1', name: 'Xe máy', highlight: 'Đến 125 cm³', note: 'Xe điện đến 11 kW' },
      { id: 'A', name: 'Mô tô phân khối lớn', highlight: 'Trên 125 cm³', note: 'Bao gồm A1' },
      { id: 'B1', name: 'Mô tô ba bánh', highlight: 'Xe ba bánh', note: 'Bao gồm A1' },
    ],
  },
  {
    id: 'car',
    label: 'Ô tô',
    cards: [
      { id: 'B', name: 'Ô tô con', highlight: 'Đến 8 chỗ', note: 'Tải ≤ 3.500 kg' },
      { id: 'C1', name: 'Tải trung', highlight: '3,5 – 7,5 tấn', note: 'Bao gồm B' },
      { id: 'C', name: 'Tải nặng', highlight: 'Trên 7,5 tấn', note: 'Bao gồm B, C1' },
      { id: 'D1', name: 'Xe khách nhỏ', highlight: '9 – 16 chỗ', note: 'Không kể tài xế' },
      { id: 'D2', name: 'Xe khách trung', highlight: '17 – 29 chỗ', note: 'Kể cả xe buýt' },
      { id: 'D', name: 'Xe khách lớn', highlight: 'Trên 29 chỗ', note: 'Kể cả xe giường nằm' },
    ],
  },
  {
    id: 'trailer',
    label: 'Rơ-moóc',
    cards: [
      { id: 'BE', name: 'B kéo rơ-moóc', highlight: 'Rơ-moóc > 750 kg', note: 'Xe hạng B' },
      { id: 'C1E', name: 'C1 kéo rơ-moóc', highlight: 'Rơ-moóc > 750 kg', note: 'Xe hạng C1' },
      { id: 'CE', name: 'C kéo rơ-moóc', highlight: 'Đầu kéo, sơ mi rơ-moóc', note: 'Xe hạng C' },
      { id: 'D1E', name: 'D1 kéo rơ-moóc', highlight: 'Rơ-moóc > 750 kg', note: 'Xe hạng D1' },
      { id: 'D2E', name: 'D2 kéo rơ-moóc', highlight: 'Rơ-moóc > 750 kg', note: 'Xe hạng D2' },
      { id: 'DE', name: 'D kéo rơ-moóc', highlight: 'Xe khách nối toa', note: 'Xe hạng D' },
    ],
  },
];

const LANDING_IDS = new Set(LANDING_CLASSES.map((c) => c.id));

const CardBody = ({ card, linked }: { card: ClassCard; linked: boolean }) => (
  <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <View className="items-center justify-center bg-white pb-1 pt-7">
      {/* Size as a style: width/height classes are not applied to Image on web. */}
      <Image source={CLASS_IMAGES[card.id]} resizeMode="contain" style={{ width: '100%', height: 92 }} />
      <View className="absolute left-2.5 top-2.5 rounded-md bg-primary-light px-2 py-0.5">
        <Text className="text-xs font-bold text-primary">{card.id}</Text>
      </View>
      {linked ? (
        <View className="absolute right-2.5 top-2.5">
          <Ionicons name="arrow-forward" size={14} color="#94a3b8" style={{ transform: [{ rotate: '-45deg' }] }} />
        </View>
      ) : null}
    </View>
    <View className="gap-0.5 border-t border-slate-100 px-3 pb-3 pt-2.5">
      <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
        {card.name}
      </Text>
      <Text className="text-base font-bold text-primary" numberOfLines={1}>
        {card.highlight}
      </Text>
      <Text className="text-xs text-slate-500" numberOfLines={1}>
        {card.note}
      </Text>
    </View>
  </View>
);

/** Cards for one license class; opens that class's practice-test page when there is one. */
const ClassCardTile = ({ card }: { card: ClassCard }) => {
  const linked = LANDING_IDS.has(card.id);
  return (
    <View className="w-1/2 p-1.5">
      {linked ? (
        <Link href={paths.licenseClass(card.id) as Href} asChild>
          <Pressable accessibilityLabel={`Hạng ${card.id}: ${card.name}`} className="active:opacity-80">
            <CardBody card={card} linked />
          </Pressable>
        </Link>
      ) : (
        <CardBody card={card} linked={false} />
      )}
    </View>
  );
};

/** "Bạn được lái xe gì?": license classes grouped into tabs, two picture cards per row. */
export const ClassGrid = () => {
  const [group, setGroup] = useState<GroupId>('car');
  const current = GROUPS.find((g) => g.id === group) ?? GROUPS[1];
  return (
    <View className="gap-3">
      <View className="flex-row gap-2" accessibilityRole="tablist">
        {GROUPS.map((g) => {
          const active = g.id === group;
          return (
            <Pressable
              key={g.id}
              onPress={() => setGroup(g.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              className={'flex-1 items-center rounded-xl py-2.5 active:opacity-80 ' + (active ? 'bg-primary' : 'border border-slate-200 bg-white')}
            >
              <Text className={'text-sm font-semibold ' + (active ? 'text-white' : 'text-slate-600')}>{g.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View className="-mx-1.5 flex-row flex-wrap">
        {current?.cards.map((card) => (
          <ClassCardTile key={card.id} card={card} />
        ))}
      </View>
    </View>
  );
};
