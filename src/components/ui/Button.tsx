import type { LucideIcon } from '@/components/ui/icons';
import { Pressable } from 'react-native';
import { Txt } from './Txt';

type Variant = 'primary' | 'soft' | 'outline';

type Props = {
  label: string;
  onPress?: () => void;
  /** primary: filled blue · soft: light blue · outline: white with grey border */
  variant?: Variant;
  icon?: LucideIcon;
  /** Icon after the label, e.g. a chevron on "Câu tiếp". */
  trailingIcon?: LucideIcon;
  /** Fully rounded pill (quiz footers) instead of 14px corners. */
  pill?: boolean;
  disabled?: boolean;
  /** Extra classes on the button, e.g. `flex-1`. */
  className?: string;
};

const BOX: Record<Variant, string> = {
  primary: 'bg-primary shadow-primary',
  soft: 'border-[1.5px] border-blue-200 bg-primary-soft',
  outline: 'border-[1.5px] border-slate-300 bg-white',
};

const TEXT: Record<Variant, string> = { primary: 'text-white', soft: 'text-primary-dark', outline: 'text-ink' };

const ICON: Record<Variant, string> = { primary: '#ffffff', soft: '#1d4ed8', outline: '#1e293b' };

export const Button = ({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  trailingIcon: Trailing,
  pill = false,
  disabled = false,
  className = '',
}: Props) => {
  const iconColor = disabled ? '#94a3b8' : ICON[variant];
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      className={
        `h-12 flex-row items-center justify-center gap-1.5 px-3 active:scale-[0.97] active:opacity-90 ` +
        `${pill ? 'rounded-full' : 'rounded-[14px]'} ` +
        `${disabled ? 'border-[1.5px] border-slate-200 bg-slate-100' : BOX[variant]} ${className}`
      }
    >
      {Icon ? <Icon size={18} color={iconColor} strokeWidth={2.5} /> : null}
      <Txt className={`text-base font-semibold ${disabled ? 'text-slate-400' : TEXT[variant]}`} numberOfLines={1}>
        {label}
      </Txt>
      {Trailing ? <Trailing size={18} color={iconColor} strokeWidth={2.5} /> : null}
    </Pressable>
  );
};
