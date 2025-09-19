import { useEffect, useMemo } from 'react';
import { StrategyKey } from '@/constants/strategies';
import { usePortfolioStore } from '@/store';
import { useApy } from '@/hooks/useStrategyMetrics';

export interface OptimizationSuggestion {
  id: string;
  title: string;
  subtitle: string;
  gain: number;
  sourceKey: StrategyKey;
  targetKey: StrategyKey;
  percent: number;
}

// TODO: Query these from MCP or elsewhere instead of hardcoding for demo purposes
export const useOptimizationSuggestions = (): {
  optimizationSuggestions: OptimizationSuggestion[];
  shouldRebalance: boolean;
  rebalanceGains: number;
} => {
  const { data, positions } = usePortfolioStore();
  const { data: apyUSDN } = useApy('USDN');
  const { data: apyUSDNVault } = useApy('USDNVault');
  const { data: apyAaveEthereum } = useApy('Aave_Ethereum');
  const { data: apyAaveArbitrum } = useApy('Aave_Arbitrum');
  const { data: apyCompoundEthereum } = useApy('Compound_Ethereum');

  const portfolioId = data?.portfolioOfferId ?? null;

  const actualAllocations = useMemo(() => {
    const totalPortfolioValue = Object.values(positions).reduce((sum, pos) => {
      if (pos?.data) {
        if (pos.data.balance) {
          return sum + pos.data.balance.netBalance;
        }
        return sum + (pos.data.netTransfers.value as bigint);
      }
      return sum;
    }, 0n);

    const allocationMap: Record<string, number> = {};

    Object.values(positions).forEach(pos => {
      if (!pos?.data) return;
      const balance = pos.data.balance
        ? pos.data.balance.netBalance
        : (pos.data.netTransfers.value as bigint);
      const percent =
        totalPortfolioValue > 0n
          ? Number((balance * 100n) / totalPortfolioValue)
          : 0;
      allocationMap[pos.key] = percent;
    });

    return allocationMap;
  }, [positions]);

  const apys = useMemo(
    () => ({
      USDN: apyUSDN ?? null,
      USDNVault: apyUSDNVault ?? null,
      Aave_Ethereum: apyAaveEthereum ?? null,
      Aave_Arbitrum: apyAaveArbitrum ?? null,
      Compound_Ethereum: apyCompoundEthereum ?? null,
    }),
    [
      apyUSDN,
      apyUSDNVault,
      apyAaveEthereum,
      apyAaveArbitrum,
      apyCompoundEthereum,
    ],
  );

  useEffect(() => {
    // Context needed for the optimization query implementation
    console.log('[useOptimizationSuggestions] portfolioId', portfolioId);
    console.log(
      '[useOptimizationSuggestions] targetAllocations',
      data?.targetAllocations ?? {},
    );
    console.log(
      '[useOptimizationSuggestions] currentActualAllocations',
      actualAllocations,
    );
    console.log('[useOptimizationSuggestions] apys', apys);
  }, [portfolioId, data?.targetAllocations, actualAllocations, apys]);

  const optimizationSuggestions: OptimizationSuggestion[] = [
    {
      id: '1',
      title: 'Move AAVE allocation from Arbitrum to Ethereum',
      subtitle: 'Ethereum has a 1.4% higher APY for AAVE',
      gain: 1234, // USD per year
      sourceKey: 'Aave_Arbitrum',
      targetKey: 'Aave_Ethereum',
      percent: 100, // 100% of the allocation
    },
    {
      id: '2',
      title: 'Move Compound allocation to Boost USDN',
      subtitle:
        'Boost USDN provides significantly higher yield with acceptable increase in exposure',
      gain: 506, // USD per year
      sourceKey: 'Compound_Ethereum',
      targetKey: 'USDNVault',
      percent: 100, // 100% of the allocation
    },
  ];

  return {
    optimizationSuggestions,
    shouldRebalance: true,
    rebalanceGains: 1234,
  };
};
