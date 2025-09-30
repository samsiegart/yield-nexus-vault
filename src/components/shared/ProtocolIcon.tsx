import React from 'react';
import { protocolIcons } from '@/constants/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ProtocolIconProps {
  protocolId: string;
  protocolName: string;
  height?: number;
  width?: number;
}

const ProtocolIcon: React.FC<ProtocolIconProps> = ({
  protocolId,
  protocolName,
  height = 5,
  width = 5,
}) => {
  const iconUrl = protocolIcons[protocolId];
  const displayName = protocolName || protocolId || '?';
  const initial = displayName ? displayName.charAt(0).toUpperCase() : '?';

  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt={protocolName}
        className={cn('object-contain', `h-${height}`, `w-${width}`)}
      />
    );
  }

  return <Badge variant="icon">{initial}</Badge>;
};

export default ProtocolIcon;
