import { useMemo } from 'react';
import type { StrategyKey } from '@/constants/strategies';
import { useInstruments } from '@/hooks/useInstruments';

export const useApy = (key: StrategyKey) => {
  const { byId, apyById, isLoading, isError, error } = useInstruments();

  return useMemo(() => {
    const instrument = byId[key];
    return {
      data: apyById[key] ?? instrument?.baseApy ?? 0,
      isLoading,
      isFetching: isLoading,
      isError,
      error,
    };
  }, [apyById, byId, error, isError, isLoading, key]);
};

export const useTvl = (key: StrategyKey) => {
  const { byId, isLoading, isError, error } = useInstruments();

  return useMemo(() => {
    const instrument = byId[key];
    return {
      data: instrument?.tvl ?? 0,
      isLoading,
      isFetching: isLoading,
      isError,
      error,
    };
  }, [byId, error, isError, isLoading, key]);
};
