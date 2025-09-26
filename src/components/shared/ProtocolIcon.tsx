import React from 'react';
import { protocolIcons } from '@/constants/icons';
import { Badge } from '@/components/ui/badge';

interface ProtocolIconProps {
  protocolId: string;
  protocolName: string;
}

const ProtocolIcon: React.FC<ProtocolIconProps> = ({
  protocolId,
  protocolName,
}) => {
  const iconUrl = protocolIcons[protocolId];
  const displayName = protocolName || protocolId || '?';
  const initial = displayName ? displayName.charAt(0).toUpperCase() : '?';

  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt={protocolName}
        className="w-5 h-5 object-contain"
      />
    );
  }

  return <Badge variant="icon">{initial}</Badge>;
};

export default ProtocolIcon;
