import React from 'react';
import { Badge } from './badge';
import { capitalize } from '@/lib/utils';
import ProtocolIcon from '../shared/ProtocolIcon';
import TruncatedText from '../shared/TruncatedText';
import ApyDisplay from '../shared/ApyDisplay';
import NetworkDisplay from '../shared/NetworkDisplay';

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
            chainName={capitalize(strategy.chain)}
          />
        </div>
      </div>
    </div>
  );
};

export default StrategyDisplay;
