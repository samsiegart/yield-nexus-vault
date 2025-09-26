import React from 'react';
import { cn } from '@/lib/utils';

type DividerVariant = 'default' | 'muted';

interface DividerProps {
  className?: string;
  variant?: DividerVariant;
}

const variantClasses: Record<DividerVariant, string> = {
  default: 'border-divider',
  muted: 'border-[hsla(0,0%,100%,0.1)]',
};

const Divider: React.FC<DividerProps> = ({
  className,
  variant = 'default',
}) => {
  return (
    <div
      className={cn('border-t', variantClasses[variant], className)}
      role="separator"
    />
  );
};

export default Divider;
