import React from 'react';
import ChainIcon from '@/components/shared/ChainIcon';
import { cn } from '@/lib/utils';

interface NetworkDisplayProps {
  chainId: string;
  chainName: string;
  className?: string;
  height?: number;
  width?: number;
}

const NetworkDisplay: React.FC<NetworkDisplayProps> = ({
  chainId,
  chainName,
  className,
  height = 5,
  width = 5,
}) => {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <ChainIcon
        chainId={chainId}
        chainName={chainName}
        height={height}
        width={width}
      />
      <span>{chainName}</span>
    </div>
  );
};

export default NetworkDisplay;
