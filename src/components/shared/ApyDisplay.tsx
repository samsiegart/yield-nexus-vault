import React from 'react';
import { formatApy } from '@/lib/utils';
import { useApy } from '@/hooks/useStrategyMetrics';
import type { StrategyKey } from '@/constants/strategies';

interface ApyDisplayProps {
  strategyKey: StrategyKey;
}

const ApyDisplay: React.FC<ApyDisplayProps> = ({ strategyKey }) => {
  const { data: apy, isLoading } = useApy(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span className="text-badge-apy-text">{formatApy(apy)}</span>;
};

export default ApyDisplay;
