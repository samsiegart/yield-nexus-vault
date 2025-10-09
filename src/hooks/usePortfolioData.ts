import { useAgoric } from '@agoric/react-components';
import { useMemo } from 'react';
import { useYdsClient } from '@/services/yds';
import type { GetPortfoliosByWalletWalletAddress200 } from '@/services/yds/mainnetYmax1/schemas';
import type { getPortfoliosByWalletWalletAddressResponse } from '@/services/yds/mainnetYmax1/client';
import type { PortfolioData as StorePortfolioData, Position } from '@/store';

type PortfolioPositions = Record<string, Position>;

type PortfolioSummary = StorePortfolioData;

interface PortfolioDataResult {
  raw: getPortfoliosByWalletWalletAddressResponse | undefined;
  portfolio: PortfolioSummary | undefined;
  positions: PortfolioPositions;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
}

function extractRawPortfolio(
  response: getPortfoliosByWalletWalletAddressResponse | undefined,
): GetPortfoliosByWalletWalletAddress200 | undefined {
  if (response && 'status' in response && response.status === 200) {
    return response.data as GetPortfoliosByWalletWalletAddress200;
  }
  return undefined;
}

const DISPLAY_SCALE = 1_000_000;

const toDenomAmount = (value: number | null | undefined): bigint => {
  if (value === null || value === undefined) {
    return 0n;
  }
  return BigInt(Math.round(value * DISPLAY_SCALE));
};

const mapPositions = (
  rawPortfolio: GetPortfoliosByWalletWalletAddress200 | undefined,
): PortfolioPositions => {
  if (!rawPortfolio) {
    return {};
  }

  const targetAllocation = rawPortfolio.data.targetAllocation ?? {};
  const balances = rawPortfolio.data.latestSnapshot?.balances?.positions ?? {};

  const strategyKeys = new Set<string>([
    ...Object.keys(targetAllocation),
    ...Object.keys(balances),
  ]);

  const positions: PortfolioPositions = {};

  strategyKeys.forEach(key => {
    const netBalance = toDenomAmount(balances[key]);

    positions[key] = {
      key,
      loading: false,
      error: undefined,
      data: {
        protocol: key,
        accountId: '',
        netTransfers: {
          brand: { name: 'nat' },
          value: netBalance,
        },
        totalIn: {
          brand: { name: 'nat' },
          value: 0n,
        },
        totalOut: {
          brand: { name: 'nat' },
          value: 0n,
        },
        balance: {
          supplyBalance: netBalance,
          borrowAmount: 0n,
          netBalance,
        },
      },
    };
  });

  return positions;
};

const mapPortfolioSummary = (
  rawPortfolio: GetPortfoliosByWalletWalletAddress200 | undefined,
): PortfolioSummary | undefined => {
  if (!rawPortfolio) {
    return undefined;
  }

  return {
    portfolioOfferId: rawPortfolio.data.portfolioId ?? null,
    targetAllocations: rawPortfolio.data.targetAllocation ?? {},
    accountIdByChain: {},
  };
};

export const usePortfolioData = (): PortfolioDataResult => {
  const { address } = useAgoric();
  const ydsClient = useYdsClient();

  const queryEnabled = Boolean(address);

  const query = ydsClient.useGetPortfoliosByWalletWalletAddress(address ?? '', {
    query: {
      enabled: queryEnabled,
      staleTime: 5 * 60 * 1_000,
      refetchInterval: 10_000,
    },
  });

  return useMemo<PortfolioDataResult>(() => {
    if (!queryEnabled) {
      return {
        raw: undefined,
        portfolio: undefined,
        positions: {},
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: () => {},
      };
    }

    const responseStatus =
      query.data && 'status' in query.data ? query.data.status : undefined;
    const isErrorResponse =
      responseStatus !== undefined && responseStatus !== 200;

    const rawPortfolio = extractRawPortfolio(query.data);

    const portfolio = mapPortfolioSummary(rawPortfolio);
    const positions = mapPositions(rawPortfolio);
    console.log('positions', positions);
    console.log('portfolio', portfolio);

    return {
      raw: query.data,
      portfolio,
      positions,
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      isError: query.isError || isErrorResponse,
      error:
        query.isError || isErrorResponse
          ? (query.error ??
            (isErrorResponse
              ? new Error(
                  (
                    query.data as {
                      data?: { message?: string; error?: string };
                    }
                  )?.data?.message ??
                    (
                      query.data as {
                        data?: { message?: string; error?: string };
                      }
                    )?.data?.error ??
                    `Request failed with status ${responseStatus}`,
                )
              : undefined))
          : undefined,
      refetch: query.refetch,
    };
  }, [
    queryEnabled,
    query.data,
    query.error,
    query.isError,
    query.isFetching,
    query.isLoading,
    query.refetch,
  ]);
};
