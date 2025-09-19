import { useMemo } from 'react';
import { usePortfolioStore } from '@/store';
import { BASE_STRATEGIES } from '@/constants/strategies';
import type { BaseStrategy } from '@/types/portfolio';
import type { StrategyKey } from '@/constants/strategies';

export interface UnifiedPosition {
  key: StrategyKey;
  strategy: BaseStrategy;
  targetAllocation: number;
  actualAllocation: number;
  balance: bigint;
  hasPosition: boolean;
  loading: boolean;
  error?: Error;
}

export const usePortfolioPositions = (): UnifiedPosition[] => {
  const { positions, data } = usePortfolioStore();

  return useMemo(() => {
    const targetAllocations = data?.targetAllocations || {};

    // Only show strategies that have target allocations
    return Object.entries(targetAllocations)
      .filter(([_, allocation]) => allocation > 0) // Only include strategies with > 0 allocation
      .map(([key, targetAllocation]) => {
        const strategyKey = key as StrategyKey;
        const strategy = BASE_STRATEGIES.find(s => s.key === strategyKey);
        const position = positions[strategyKey];

        if (!strategy) {
          // If strategy not found in BASE_STRATEGIES, skip it
          return null;
        }

        // Calculate actual allocation and position value
        let actualAllocation = 0;
        let balance = 0n;
        let hasPosition = false;

        if (position?.data) {
          hasPosition = true;

          // Use Spectrum balance if available, otherwise fall back to netTransfers
          if (position.data.balance) {
            balance = position.data.balance.netBalance;
          } else {
            balance = position.data.netTransfers.value as bigint;
          }

          // Calculate actual allocation as percentage of total portfolio
          const totalPortfolioValue = Object.values(positions).reduce(
            (sum, pos) => {
              if (pos.data) {
                if (pos.data.balance) {
                  return sum + pos.data.balance.netBalance;
                } else {
                  return sum + (pos.data.netTransfers.value as bigint);
                }
              }
              return sum;
            },
            0n,
          );

          actualAllocation =
            totalPortfolioValue > 0n
              ? Number((balance * 100n) / totalPortfolioValue)
              : 0;
        }

        return {
          key: strategyKey,
          strategy,
          targetAllocation,
          actualAllocation,
          balance,
          hasPosition,
          loading: position?.loading || false,
          error: position?.error,
        };
      })
      .filter(
        (position): position is NonNullable<typeof position> =>
          position !== null,
      );
  }, [positions, data?.targetAllocations]);
};
