import type { ButtonHTMLAttributes } from 'react';
import { haptic, type HapticKind } from '@/hooks/useHaptic';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  hapticKind?: HapticKind;
}

export function Button({
  variant = 'primary',
  size = 'lg',
  hapticKind = 'tap',
  onClick,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      data-variant={variant}
      data-size={size}
      className={className ? `pa-button ${className}` : 'pa-button'}
      onClick={(e) => {
        haptic(hapticKind);
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
