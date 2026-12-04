import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { COLORS } from '@/theme/colors';

type Props = {
  title: string;
  description?: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  /** Icon and badge color; defaults to the app's main color. Use red/amber only when the item means a warning. */
  color?: string;
  badge?: string;
  onPress?: () => void;
};

export const MenuCard = ({ title, description, icon, color = COLORS.primary, badge, onPress }: Props) => {
  const card = (
    <View className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3.5">
      <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: `${color}1a` }}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-slate-800">{title}</Text>
        {description ? <Text className="text-sm text-slate-500">{description}</Text> : null}
      </View>
      {badge ? (
        <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: `${color}1a` }}>
          <Text className="text-xs font-bold" style={{ color }}>
            {badge}
          </Text>
        </View>
      ) : null}
      {onPress ? <Ionicons name="chevron-forward" size={20} color={COLORS.lineStrong} /> : null}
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
