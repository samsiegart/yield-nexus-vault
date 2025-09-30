import { useMemo } from 'react';
import { useYdsClient } from '@/services/yds';
import type {
  FlowStatusRecord,
  GetPortfoliosPortfolioIdActivity200,
} from '@/services/yds/mainnet/schemas';
import type { getPortfoliosPortfolioIdActivityResponse } from '@/services/yds/mainnet/client';
import { usePortfolioData } from '@/hooks/usePortfolioData';

interface PortfolioActivityResult {
  raw: getPortfoliosPortfolioIdActivityResponse | undefined;
  flows: FlowStatusRecord[];
  inProgressFlows: FlowStatusRecord[];
  completedFlows: FlowStatusRecord[];
  failedFlows: FlowStatusRecord[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
}

function extractActivityData(
  response: getPortfoliosPortfolioIdActivityResponse | undefined,
): GetPortfoliosPortfolioIdActivity200 | undefined {
  if (response && 'status' in response && response.status === 200) {
    return response.data as GetPortfoliosPortfolioIdActivity200;
  }
  return undefined;
}

export const usePortfolioActivity = (): PortfolioActivityResult => {
  const { portfolio } = usePortfolioData();
  const portfolioId = portfolio?.portfolioOfferId;
  const ydsClient = useYdsClient();

  const queryEnabled = Boolean(portfolioId);

  console.log(
    '[usePortfolioActivity] portfolioId:',
    portfolioId,
    'enabled:',
    queryEnabled,
  );

  const query = ydsClient.useGetPortfoliosPortfolioIdActivity(
    portfolioId ?? '',
    {
      query: {
        enabled: queryEnabled,
        staleTime: 10_000, // 10 seconds cache as per YDS endpoint
        refetchInterval: 15_000, // Refetch every 15 seconds for live updates
      },
    },
  );

  console.log('[usePortfolioActivity] query status:', {
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    data: query.data,
  });

  return useMemo<PortfolioActivityResult>(() => {
    if (!queryEnabled) {
      return {
        raw: undefined,
        flows: [],
        inProgressFlows: [],
        completedFlows: [],
        failedFlows: [],
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
      };
    }

    const responseStatus =
      query.data && 'status' in query.data ? query.data.status : undefined;
    const isErrorResponse =
      responseStatus !== undefined && responseStatus !== 200;

    const activityData = extractActivityData(query.data);
    const flows = activityData?.flows ?? [];

    // Categorize flows by state
    const inProgressFlows = flows.filter(
      flow => flow.state === 'run' || flow.state === 'undo',
    );
    const completedFlows = flows.filter(flow => flow.state === 'done');
    const failedFlows = flows.filter(flow => flow.state === 'fail');

    return {
      raw: query.data,
      flows,
      inProgressFlows,
      completedFlows,
      failedFlows,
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
    };
  }, [
    queryEnabled,
    query.data,
    query.error,
    query.isError,
    query.isFetching,
    query.isLoading,
  ]);
};
