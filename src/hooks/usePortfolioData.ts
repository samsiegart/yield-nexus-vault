import { useAgoric } from '@agoric/react-components';
import { useMemo } from 'react';
import {
  useGetPortfoliosByWalletWalletAddress,
  type getPortfoliosByWalletWalletAddressResponse,
} from '@/services/yds/client';
import { type GetPortfoliosByWalletWalletAddress200 } from '@/services/yds/schemas';

interface PortfolioDataResult {
  raw: getPortfoliosByWalletWalletAddressResponse | undefined;
  portfolio: GetPortfoliosByWalletWalletAddress200 | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
}

function extractPortfolio(
  response: getPortfoliosByWalletWalletAddressResponse | undefined,
): GetPortfoliosByWalletWalletAddress200 | undefined {
  if (response && 'status' in response && response.status === 200) {
    return response.data as GetPortfoliosByWalletWalletAddress200;
  }
  return undefined;
}

export const usePortfolioData = (): PortfolioDataResult => {
  const { address } = useAgoric();

  const queryEnabled = Boolean(address);

  const query = useGetPortfoliosByWalletWalletAddress(address ?? '', {
    query: {
      enabled: queryEnabled,
      staleTime: 60_000,
    },
  });

  return useMemo<PortfolioDataResult>(() => {
    if (!queryEnabled) {
      return {
        raw: undefined,
        portfolio: undefined,
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
      };
    }

    return {
      raw: query.data,
      portfolio: extractPortfolio(query.data),
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      isError: query.isError,
      error: query.error,
    };
  }, [
    queryEnabled,
    query.data,
    query.isLoading,
    query.isFetching,
    query.isError,
    query.error,
  ]);
};
