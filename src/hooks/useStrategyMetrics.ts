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

// TODO: fetch real TVL from YDS once supported
export const useTvl = (key: StrategyKey) => {
  return {
    data: 0,
    isLoading: false,
    isFetching: false,
    isError: false,
    error: undefined,
  };
};
