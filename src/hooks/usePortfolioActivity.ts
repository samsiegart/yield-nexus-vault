import { useMemo } from 'react';
import { useYdsClient } from '@/services/yds';
import type {
  GetPortfoliosPortfolioIdActivity200OneFlowsItem,
  GetPortfoliosPortfolioIdActivity200One,
} from '@/services/yds/mainnet/schemas';
import type { getPortfoliosPortfolioIdActivityResponse } from '@/services/yds/mainnet/client';
import { usePortfolioData } from '@/hooks/usePortfolioData';

interface PortfolioActivityResult {
  raw: getPortfoliosPortfolioIdActivityResponse | undefined;
  flows: GetPortfoliosPortfolioIdActivity200OneFlowsItem[];
  inProgressFlows: GetPortfoliosPortfolioIdActivity200OneFlowsItem[];
  completedFlows: GetPortfoliosPortfolioIdActivity200OneFlowsItem[];
  failedFlows: GetPortfoliosPortfolioIdActivity200OneFlowsItem[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
}

function extractActivityData(
  response: getPortfoliosPortfolioIdActivityResponse | undefined,
): GetPortfoliosPortfolioIdActivity200One | undefined {
  if (response && 'status' in response && response.status === 200) {
    return response.data as GetPortfoliosPortfolioIdActivity200One;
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

    const sortFlows = (
      a: GetPortfoliosPortfolioIdActivity200OneFlowsItem,
      b: GetPortfoliosPortfolioIdActivity200OneFlowsItem,
    ) => {
      const timestampDiff = b.lastUpdatedAt - a.lastUpdatedAt;
      if (timestampDiff !== 0) {
        return timestampDiff;
      }

      const getFlowNumber = (flowKey: string) => {
        const match = flowKey.match(/flow(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
      };

      const aNum = getFlowNumber(a.flowKey);
      const bNum = getFlowNumber(b.flowKey);

      return bNum - aNum;
    };

    const inProgressFlows = flows
      .filter(flow => flow.state === 'run' || flow.state === 'undo')
      .sort(sortFlows);

    const completedFlows = flows
      .filter(flow => flow.state === 'done')
      .sort(sortFlows);

    const failedFlows = flows
      .filter(flow => flow.state === 'fail')
      .sort(sortFlows);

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
