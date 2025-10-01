import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center border px-2 py-1 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-3xl',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive:
          'border-transparent bg-destructive text-destructive-foreground',
        outline: 'text-foreground',
        primary: 'border-transparent bg-badgePrimary text-[hsla(0,0%,4%,1)]',
        brand: 'border-transparent bg-brand-gradient text-[hsla(0,0%,4%,1)]',
        apy: 'bg-badge-apy-bg text-badge-apy-text border border-badge-apy-border px-2.5 py-[3px] rounded-md uppercase text-xs leading-4',
        icon: 'bg-secondary text-secondary-foreground border-secondary w-5 h-5 rounded-full text-xs font-semibold uppercase flex items-center justify-center',
        info: 'bg-textInfo/10 text-textInfo border-textInfo/30',
        warning: 'bg-textWarning/10 text-textWarning border-textWarning/30',
        success: 'bg-textSuccess/10 text-textSuccess border-textSuccess/30',
        error:
          'bg-button-destructive-bg text-button-destructive-text border-button-destructive-border',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export { Badge, badgeVariants };
