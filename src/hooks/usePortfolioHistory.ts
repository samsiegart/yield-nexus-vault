import { useMemo } from 'react';
import { useYdsClient } from '@/services/yds';
import { usePortfolioData } from './usePortfolioData';
import type { GetPortfoliosPortfolioIdHistoryParams } from '@/services/yds/mainnetYmax1/schemas';

export interface HistoricalDataPoint {
  date: string;
  value: number;
  timestamp: string;
}

interface UsePortfolioHistoryResult {
  data: HistoricalDataPoint[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
}

export const usePortfolioHistory = (
  options: GetPortfoliosPortfolioIdHistoryParams = {},
): UsePortfolioHistoryResult => {
  const ydsClient = useYdsClient();
  const { portfolio } = usePortfolioData();

  const portfolioId = portfolio?.portfolioOfferId;
  const queryEnabled = Boolean(portfolioId);

  const query = ydsClient.useGetPortfoliosPortfolioIdHistory(
    portfolioId,
    options,
    {
      query: {
        enabled: queryEnabled,
        refetchInterval: 5 * 60 * 1_000,
      },
    },
  );

  const transformedData = useMemo<HistoricalDataPoint[]>(() => {
    if (!query.data || !('data' in query.data) || query.data.status !== 200) {
      return [];
    }

    const historyData = query.data.data;
    if (!historyData.data || !Array.isArray(historyData.data)) {
      return [];
    }

    return historyData.data
      .map(item => ({
        date: new Date(item.ts).toISOString().split('T')[0], // Format as YYYY-MM-DD
        value: Object.values(item.balances.positions).reduce(
          (sum, balance) => sum + balance,
          0,
        ),
        timestamp: item.ts,
      }))
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      );
  }, [query.data]);

  console.log('history data', transformedData);

  return {
    data: transformedData,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
  };
};
