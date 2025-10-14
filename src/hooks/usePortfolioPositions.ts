import { useMemo } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { useInstruments } from '@/hooks/useInstruments';
import type { InstrumentStrategy, StrategyKey } from '@/constants/strategies';
import { getChainName } from '@/constants/caipChains';

export interface UnifiedPosition {
  key: StrategyKey;
  strategy: InstrumentStrategy | undefined;
  targetAllocation: number;
  actualAllocation: number;
  balance: bigint;
  hasPosition: boolean;
  loading: boolean;
  error?: Error;
}

export interface UsePortfolioPositionsResult {
  positions: UnifiedPosition[];
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
}

export const usePortfolioPositions = (): UsePortfolioPositionsResult => {
  const { portfolio, positions, isLoading, isError, error } =
    usePortfolioData();
  const { byId: instrumentsById } = useInstruments();

  const unifiedPositions = useMemo(() => {
    const targetAllocations = portfolio?.targetAllocations || {};

    const totalPortfolioValue = Object.values(positions).reduce<bigint>(
      (sum, pos) => {
        if (pos.data?.balance?.netBalance !== undefined) {
          return sum + pos.data.balance.netBalance;
        }
        return sum;
      },
      0n,
    );

    const instrumentKeys = new Set<string>([
      ...Object.keys(targetAllocations),
      ...Object.keys(positions),
    ]);

    return Array.from(instrumentKeys).map(instrumentId => {
      const targetAllocation = targetAllocations[instrumentId] ?? 0;
      const position = positions[instrumentId];
      const instrument = instrumentsById[instrumentId];

      const balance = position?.data?.balance?.netBalance ?? 0n;
      const hasPosition = balance > 0n;

      const actualAllocation =
        totalPortfolioValue > 0n
          ? Number((balance * 100n) / totalPortfolioValue)
          : 0;

      const strategy: InstrumentStrategy = {
        key: instrument?.id ?? instrumentId,
        instrumentId: instrument?.id ?? instrumentId,
        protocolId: instrument?.protocol?.id ?? instrumentId,
        protocolName:
          instrument?.protocol?.name ??
          instrument?.protocol?.id ??
          instrumentId,
        networkId: instrument?.caipChainId ?? instrumentId,
        networkName: instrument?.caipChainId
          ? getChainName(instrument.caipChainId)
          : instrumentId,
        assetSymbol: instrument?.asset?.symbol ?? '',
        baseApy: instrument?.baseApy,
      };

      return {
        key: instrumentId,
        strategy,
        targetAllocation,
        actualAllocation,
        balance,
        hasPosition,
        loading: false,
        error: undefined,
      };
    });
  }, [instrumentsById, portfolio?.targetAllocations, positions]);

  return {
    positions: unifiedPositions,
    isLoading,
    isError,
    error,
  };
};
