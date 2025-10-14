import React from 'react';
import { formatUsdCompact } from '@/lib/utils';
import { useTvl } from '@/hooks/useStrategyMetrics';
import type { StrategyKey } from '@/constants/strategies';

interface TvlDisplayProps {
  strategyKey: StrategyKey;
  className?: string;
}

const TvlDisplay: React.FC<TvlDisplayProps> = ({ strategyKey, className }) => {
  const { data: tvl, isLoading } = useTvl(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span className={className}>{formatUsdCompact(tvl)}</span>;
};

export default TvlDisplay;
