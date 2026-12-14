import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Image, Text, View } from 'react-native';

type IconName = ComponentProps<typeof Ionicons>['name'];
type AgeCard = { age: number; title: string; classes: string; icon: IconName; bg: string; fg: string };

const SMALL_CARDS: [AgeCard, AgeCard][] = [
  [
    { age: 16, title: 'Xe gắn máy', classes: 'Dưới 50 cm³', icon: 'bicycle', bg: '#e6f0ea', fg: '#1f5f3f' },
    { age: 18, title: 'Mô tô, ô tô', classes: 'A1, A, B1, B, C1', icon: 'car-outline', bg: '#e1ebfb', fg: '#1d4ed8' },
  ],
  [
    { age: 24, title: 'Xe khách', classes: 'D1, D2, C1E, CE', icon: 'bus-outline', bg: '#efe8f6', fg: '#6b4c9a' },
    { age: 27, title: 'Xe khách lớn', classes: 'D, D1E, D2E, DE', icon: 'bus', bg: '#e2e8ef', fg: '#3b5270' },
  ],
];

const TRUCK = require('../../../assets/images/classes/truck-light.jpg');

const WIDE_CARD: AgeCard = { age: 21, title: 'Ô tô tải, kéo rơ-moóc', classes: 'C · BE', icon: 'cube-outline', bg: '#fdf0dc', fg: '#8a5a1c' };

const AgeNumber = ({ card, size }: { card: AgeCard; size: number }) => (
  <View className="flex-row items-baseline gap-1">
    <Text className="font-bold" style={{ color: card.fg, fontSize: size, lineHeight: size * 1.1 }}>
      {card.age}
    </Text>
    <Text className="text-sm font-medium" style={{ color: card.fg }}>
      tuổi
    </Text>
  </View>
);

const SmallCard = ({ card }: { card: AgeCard }) => (
  <View className="flex-1 gap-3 rounded-2xl p-3.5" style={{ backgroundColor: card.bg }}>
    <View className="flex-row items-start justify-between">
      <AgeNumber card={card} size={44} />
      <Ionicons name={card.icon} size={22} color={card.fg} style={{ opacity: 0.75 }} />
    </View>
    <View className="gap-1.5">
      <Text className="text-sm font-semibold" style={{ color: card.fg }}>
        {card.title}
      </Text>
      <Text className="text-xs" style={{ color: card.fg, opacity: 0.8 }}>
        {card.classes}
      </Text>
    </View>
  </View>
);

const WideCard = ({ card }: { card: AgeCard }) => (
  <View className="flex-row items-center rounded-2xl p-4" style={{ backgroundColor: card.bg }}>
    <View className="flex-1 gap-1.5">
      <AgeNumber card={card} size={44} />
      <Text className="text-sm font-semibold" style={{ color: card.fg }}>
        {card.title}
      </Text>
      <Text className="mt-1 text-base font-bold" style={{ color: card.fg }}>
        {card.classes}
      </Text>
    </View>
    {/* Multiply blends the photo's white background into the card tint. */}
    <Image source={TRUCK} resizeMode="contain" style={{ width: 130, height: 86, mixBlendMode: 'multiply' }} />
  </View>
);

/** Minimum and maximum driving ages as an asymmetric grid of tinted cards. */
export const AgeBento = () => (
  <View className="gap-3">
    <View className="flex-row gap-3">
      {SMALL_CARDS[0].map((card) => (
        <SmallCard key={card.age} card={card} />
      ))}
    </View>
    <WideCard card={WIDE_CARD} />
    <View className="flex-row gap-3">
      {SMALL_CARDS[1].map((card) => (
        <SmallCard key={card.age} card={card} />
      ))}
    </View>
    <View className="gap-3 rounded-2xl bg-[#24324a] p-4">
      <Text className="text-sm font-semibold text-slate-200">Giới hạn tuổi tối đa</Text>
      <View className="flex-row items-center">
        <View className="flex-1 items-center">
          <Text className="font-bold text-white" style={{ fontSize: 48, lineHeight: 54 }}>
            57
          </Text>
          <Text className="text-sm text-slate-300">Nam</Text>
        </View>
        <View className="h-12 w-px bg-white/20" />
        <View className="flex-1 items-center">
          <Text className="font-bold text-white" style={{ fontSize: 48, lineHeight: 54 }}>
            55
          </Text>
          <Text className="text-sm text-slate-300">Nữ</Text>
        </View>
      </View>
      <Text className="text-center text-xs text-slate-300">Lái ô tô chở người trên 29 chỗ, xe giường nằm</Text>
    </View>
  </View>
);
