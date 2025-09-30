import React from 'react';
import { chainIcons } from '@/constants/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ChainIconProps {
  chainId: string;
  chainName: string;
  height?: number;
  width?: number;
}

const ChainIcon: React.FC<ChainIconProps> = ({
  chainId,
  chainName,
  height = 5,
  width = 5,
}) => {
  const iconUrl = chainIcons[chainId];
  const initial = (chainName || chainId).charAt(0).toUpperCase();

  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt={chainName}
        className={cn('object-contain', `h-${height}`, `w-${width}`)}
      />
    );
  }

  return <Badge variant="icon">{initial}</Badge>;
};

export default ChainIcon;
