import React from 'react';
import { formatApy } from '@/lib/utils';
import { useApy } from '@/hooks/useStrategyMetrics';
import type { StrategyKey } from '@/constants/strategies';

interface ApyDisplayProps {
  strategyKey: StrategyKey;
  className?: string;
}

const ApyDisplay: React.FC<ApyDisplayProps> = ({
  strategyKey,
  className = 'text-green-400',
}) => {
  const { data: apy, isLoading } = useApy(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span className={className}>{formatApy(apy)}</span>;
};

export default ApyDisplay;
