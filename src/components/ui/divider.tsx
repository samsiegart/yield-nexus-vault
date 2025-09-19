import React from 'react';
import { cn } from '@/lib/utils';

interface DividerProps {
  className?: string;
}

const Divider: React.FC<DividerProps> = ({ className }) => {
  return <div className={cn('border-t border-white/5', className)} />;
};

export default Divider;
