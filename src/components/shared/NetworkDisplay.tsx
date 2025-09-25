import React from 'react';
import ChainIcon from '@/components/shared/ChainIcon';

interface NetworkDisplayProps {
  chainId: string;
  chainName: string;
}

const NetworkDisplay: React.FC<NetworkDisplayProps> = ({
  chainId,
  chainName,
}) => {
  return (
    <div className="flex items-center gap-2">
      <ChainIcon chainId={chainId} chainName={chainName} />
      <span>{chainName}</span>
    </div>
  );
};

export default NetworkDisplay;
