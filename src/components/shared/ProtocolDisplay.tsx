import React from 'react';
import ProtocolIcon from '@/components/shared/ProtocolIcon';

interface ProtocolDisplayProps {
  protocolId: string;
  protocolName: string;
}

const ProtocolDisplay: React.FC<ProtocolDisplayProps> = ({
  protocolId,
  protocolName,
}) => {
  const displayName = protocolName || protocolId;

  return (
    <div className="flex items-center gap-2">
      <ProtocolIcon protocolId={protocolId} protocolName={displayName} />
      <span>{displayName}</span>
    </div>
  );
};

export default ProtocolDisplay;
