import { View } from 'react-native';

type Props = {
  /** 0–1. */
  value: number;
  /** Fill color class, e.g. `bg-primary`. */
  fill?: string;
  /** Track and height classes. */
  className?: string;
};

/** Rounded progress bar. */
export const ProgressBar = ({ value, fill = 'bg-primary', className = 'h-2 bg-slate-200' }: Props) => (
  <View className={`overflow-hidden rounded-full ${className}`}>
    <View
      className={`h-full rounded-full ${fill}`}
      style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}
    />
  </View>
);
