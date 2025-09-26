import React from 'react';
import { chainIcons } from '@/constants/icons';
import { Badge } from '@/components/ui/badge';

interface ChainIconProps {
  chainId: string;
  chainName: string;
}

const ChainIcon: React.FC<ChainIconProps> = ({ chainId, chainName }) => {
  const iconUrl = chainIcons[chainId];
  const initial = (chainName || chainId).charAt(0).toUpperCase();

  if (iconUrl) {
    return (
      <img src={iconUrl} alt={chainName} className="w-5 h-5 object-contain" />
    );
  }

  return <Badge variant="icon">{initial}</Badge>;
};

export default ChainIcon;
