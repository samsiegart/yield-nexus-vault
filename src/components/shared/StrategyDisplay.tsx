import React from 'react';
import { Badge } from '@/components/ui/badge';
import { capitalize } from '@/lib/utils';
import ProtocolIcon from '../shared/ProtocolIcon';
import TruncatedText from '@/components/shared/TruncatedText';
import NetworkDisplay from '@/components/shared/NetworkDisplay';
import ApyDisplay from '@/components/shared/ApyDisplay';
import { getChainName } from '@/constants/caipChains';

interface Strategy {
  protocolId: string;
  protocolName: string;
  name: string;
  chain: string;
  key: string;
}

interface StrategyDisplayProps {
  strategy: Strategy;
}

const StrategyDisplay: React.FC<StrategyDisplayProps> = ({ strategy }) => {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <ProtocolIcon
        protocolId={strategy.protocolId}
        protocolName={capitalize(strategy.protocolName || '')}
      />
      <div className="min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-white font-semibold truncate">
            {capitalize(strategy.protocolName || '')}
          </span>
          <Badge
            variant="apy"
            className="uppercase tracking-wide text-xs font-bold"
          >
            <ApyDisplay strategyKey={strategy.key} />
          </Badge>
        </div>
        <div className="flex items-center gap-2 text-sublabel text-sm mt-1">
          <TruncatedText text={strategy.name} />
          <span className="text-divider">|</span>
          <NetworkDisplay
            chainId={strategy.chain}
            chainName={getChainName(strategy.chain)}
          />
        </div>
      </div>
    </div>
  );
};

export default StrategyDisplay;
