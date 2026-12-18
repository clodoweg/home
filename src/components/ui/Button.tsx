/**
 * Button — Reusable button component with CVA-driven variant and size system.
 * Supports icons, loading state, and all design-system variants.
 */
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';

import { cn } from '../../lib/utils';
import type { IconComponent } from '../../types/icon';

const buttonVariants = cva(
  'inline-flex flex-row items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-ink text-surface hover:bg-ink/90 active:bg-ink/80',
        destructive: 'bg-danger text-surface hover:bg-danger/90 active:bg-danger/80',
      },
      size: {
        default: 'h-11 px-5 text-sm',
        sm: 'h-9 px-4 text-sm',
        lg: 'h-14 px-8 text-base',
        icon: 'size-11 p-2',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  label?: string;
  icon?: IconComponent;
  loading?: boolean;
  textClassName?: string;
}

/**
 * Pressable button component with variant, size, icon, and loading state support.
 *
 * @param variant - Visual style (default | destructive).
 * @param size - Touch target size (default | sm | lg | icon).
 * @param label - Text label rendered inside the button.
 * @param icon - Optional Lucide icon rendered before the label.
 * @param loading - When true, shows a spinner and disables the button.
 */
const Button = ({
  className,
  variant,
  size,
  label,
  icon: Icon,
  loading = false,
  textClassName,
  disabled,
  children,
  onClick,
  type = 'button',
  ref,
  ...props
}: ButtonProps & { ref?: React.Ref<HTMLButtonElement> }) => {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : null}
      {Icon && !loading ? <Icon size={20} /> : null}
      {label ? <span className={cn(textClassName)}>{label}</span> : null}
      {children}
    </button>
  );
};

export { Button };
