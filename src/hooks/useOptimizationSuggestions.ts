import { StrategyKey } from "@/constants/strategies";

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
  const optimizationSuggestions: OptimizationSuggestion[] = [
    {
      id: "1",
      title: "Move AAVE allocation from Arbitrum to Ethereum",
      subtitle: "Ethereum has a 1.4% higher APY for AAVE",
      gain: 1234, // USD per year
      sourceKey: "Aave_Arbitrum",
      targetKey: "Aave_Ethereum",
      percent: 100, // 100% of the allocation
    },
    {
      id: "2",
      title: "Move Compound allocation to Boost USDN",
      subtitle:
        "Boost USDN provides significantly higher yield with acceptable increase in exposure",
      gain: 506, // USD per year
      sourceKey: "Compound_Ethereum",
      targetKey: "USDNVault",
      percent: 100, // 100% of the allocation
    },
  ];

  return {
    optimizationSuggestions,
    shouldRebalance: true,
    rebalanceGains: 1234,
  };
};
