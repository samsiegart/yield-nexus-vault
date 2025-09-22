import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-button-default text-button-default-foreground hover:bg-button-default/70 disabled:bg-button-default/70 disabled:opacity-60 rounded-button shadow-xs font-medium text-sm leading-5',
        destructive:
          'bg-button-destructive-bg text-button-destructive-text border border-button-destructive-border hover:bg-button-destructive-bg-hover disabled:bg-button-destructive-bg-disabled disabled:opacity-60',
        outline:
          'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary:
          'bg-button-secondary text-button-secondary-foreground bg-button-secondary/70 hover:bg-button-secondary disabled:bg-button-secondary disabled:opacity-60 rounded-button',
        ghost:
          'text-button-secondary-foreground font-medium text-sm border border-transparent hover:border-borderActionCta transition-colors',
        nav: 'flex flex-row items-center px-4 gap-2 bg-white/5 shadow-xs rounded-xl text-white hover:bg-white/10 transition-all',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4',
        sm: 'h-9 rounded-xl px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };
