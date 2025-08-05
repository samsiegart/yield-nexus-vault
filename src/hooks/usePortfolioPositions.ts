import { useMemo } from "react";
import { usePortfolioStore } from "@/store";
import { BASE_STRATEGIES } from "@/constants/strategies";
import type { BaseStrategy } from "@/types/portfolio";
import type { StrategyKey } from "@/constants/strategies";

export interface UnifiedPosition {
  key: StrategyKey;
  strategy: BaseStrategy;
  targetAllocation: number;
  actualAllocation: number;
  netTransfers: number;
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
        const strategy = BASE_STRATEGIES.find((s) => s.key === strategyKey);
        const position = positions[strategyKey];

        if (!strategy) {
          // If strategy not found in BASE_STRATEGIES, skip it
          return null;
        }

        // Calculate actual allocation and net transfers
        let actualAllocation = 0;
        let netTransfers = 0;
        let hasPosition = false;

        if (position?.data) {
          hasPosition = true;
          netTransfers = Number(position.data.netTransfers.value) / 1_000_000; // Convert from micro units

          // Calculate actual allocation as percentage of total portfolio
          const totalPortfolioValue = Object.values(positions).reduce(
            (sum, pos) => {
              if (pos.data) {
                return sum + Number(pos.data.netTransfers.value) / 1_000_000;
              }
              return sum;
            },
            0
          );

          actualAllocation =
            totalPortfolioValue > 0
              ? (netTransfers / totalPortfolioValue) * 100
              : 0;
        }

        return {
          key: strategyKey,
          strategy,
          targetAllocation,
          actualAllocation,
          netTransfers,
          hasPosition,
          loading: position?.loading || false,
          error: position?.error,
        };
      })
      .filter(
        (position): position is NonNullable<typeof position> =>
          position !== null
      );
  }, [positions, data?.targetAllocations]);
};
