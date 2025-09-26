import React from 'react';
import { Button } from '@/components/ui/button';
import { useApy } from '@/hooks/useStrategyMetrics';
import { formatApy } from '@/lib/utils';
import { protocolIcons, chainIcons } from '@/constants/icons';
import type { BaseStrategy } from '@/types/portfolio';
import Icon from '@/components/ui/icon';

interface StrategyCardProps {
  strategy: BaseStrategy;
  onEnter: () => void;
}

const StrategyCard: React.FC<StrategyCardProps> = ({ strategy, onEnter }) => {
  const { data: apy, isLoading } = useApy(strategy.key);

  const displayApy =
    isLoading || apy === undefined ? (
      <div className="flex items-center">
        <div className="animate-spin h-4 w-4 border-2 border-green-400/60 border-t-transparent rounded-full" />
      </div>
    ) : (
      formatApy(apy)
    );

  return (
    <div className="p-4 border-borderCard border rounded-xl">
      <div className="flex items-center justify-between gap-4">
        {/* Protocol and Chain Icons with overlapping layout */}
        <div className="relative flex-shrink-0">
          {protocolIcons[strategy.protocolId] && (
            <img
              src={protocolIcons[strategy.protocolId]}
              alt="protocol"
              className="w-10 h-10"
            />
          )}
          {chainIcons[strategy.chain] && (
            <img
              src={chainIcons[strategy.chain]}
              alt="chain"
              className="w-5 h-5 absolute -bottom-1 -right-1"
            />
          )}
        </div>

        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold text-white whitespace-nowrap overflow-hidden text-ellipsis">
            {strategy.protocolId} {strategy.name}
          </span>
          <span className="text-white text-xs font-medium">
            {strategy.name}
          </span>
        </div>

        <div className="text-lg font-bold text-green-gains">{displayApy}</div>

        <Button variant="secondary" size="sm" onClick={onEnter}>
          <Icon name="add-line" size={12} />
        </Button>
      </div>
    </div>
  );
};

export default StrategyCard;
