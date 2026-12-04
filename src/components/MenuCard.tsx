import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
// App text with Be Vietnam Pro by weight (see components/ui/Txt).
import { Txt as Text } from '@/components/ui';

type Props = {
  title: string;
  description?: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  color: string;
  badge?: string;
  onPress?: () => void;
};

export const MenuCard = ({ title, description, icon, color, badge, onPress }: Props) => {
  const card = (
    <View className="flex-row items-center gap-3 rounded-card bg-white px-3.5 py-3 shadow-card">
      <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: `${color}1a` }}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-slate-900">{title}</Text>
        {description ? <Text className="text-sm text-slate-500">{description}</Text> : null}
      </View>
      {badge ? (
        <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: `${color}1a` }}>
          <Text className="text-xs font-bold" style={{ color }}>
            {badge}
          </Text>
        </View>
      ) : null}
      {onPress ? <Ionicons name="chevron-forward" size={20} color="#94a3b8" /> : null}
    </View>
  );

  if (!onPress) return card;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      {card}
    </Pressable>
  );
};
