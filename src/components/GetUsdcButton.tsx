import React from 'react';
import { Button } from '@/components/ui/button';
import { useGetUsdcDialog } from '@/stores/useGetUsdcDialog';

interface GetUsdcButtonProps {
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'secondary' | 'ghost' | 'outline';
  className?: string;
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const GetUsdcButton: React.FC<GetUsdcButtonProps> = ({
  size = 'sm',
  variant = 'secondary',
  className = 'px-3 py-1 rounded-md text-xs',
  children = 'Get USDC',
  onClick,
}) => {
  const { openDialog } = useGetUsdcDialog();

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      onClick={onClick ? onClick : openDialog}
    >
      {children}
    </Button>
  );
};
