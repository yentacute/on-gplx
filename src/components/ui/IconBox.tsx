import type { LucideIcon } from '@/components/ui/icons';
import { View } from 'react-native';

type Props = {
  icon: LucideIcon;
  /** Icon stroke color. */
  color: string;
  /** Size, shape and background classes. */
  className?: string;
  iconSize?: number;
};

/** Lucide icon on a tinted rounded square. */
export const IconBox = ({ icon: Icon, color, className = 'h-10 w-10 rounded-xl bg-primary-light', iconSize = 22 }: Props) => (
  <View className={`items-center justify-center ${className}`}>
    <Icon size={iconSize} color={color} strokeWidth={2} />
  </View>
);
