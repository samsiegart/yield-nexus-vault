import { useYdsClient } from '@/services/yds';
import type {
  OptimizationCandidate,
  OptimizationCandidatesResponse,
} from '@/services/yds/mainnetYmax1/schemas';
import type { StrategyKey } from '@/constants/strategies';
import { usePortfolioData } from '@/hooks/usePortfolioData';

export interface OptimizationSuggestion {
  id: string;
  title: string;
  subtitle: string;
  gain: number;
  sourceKey: StrategyKey | string;
  targetKey: StrategyKey | string;
  percent: number;
}

const mapCandidateToSuggestion = (
  candidate: OptimizationCandidate,
  index: number,
): OptimizationSuggestion | null => {
  const primaryAction = candidate.actions?.[0];
  if (!primaryAction) {
    return null;
  }

  const percentFromReason = primaryAction.reason?.match(/(\d+(?:\.\d+)?)%/);
  const weightPercent = primaryAction.toPoolId
    ? (candidate.targetWeights?.[primaryAction.toPoolId] ?? null)
    : null;

  const percent = Math.round(
    percentFromReason
      ? Number.parseFloat(percentFromReason[1])
      : weightPercent !== null && weightPercent !== undefined
        ? weightPercent * 100
        : 0,
  );

  const gain = Math.max(
    0,
    Math.round(
      (primaryAction.impact?.deltaMu ?? 0) * (primaryAction.amountStable ?? 0),
    ),
  );

  return {
    id: `${candidate.label}-${index}`,
    title: candidate.label,
    subtitle: primaryAction.reason ?? candidate.summary ?? '',
    gain,
    sourceKey: primaryAction.fromPoolId ?? '',
    targetKey: primaryAction.toPoolId ?? '',
    percent,
  };
};

export const useOptimizationSuggestions = () => {
  const { portfolio } = usePortfolioData();
  const portfolioId = portfolio?.portfolioOfferId;
  const ydsClient = useYdsClient();

  const query = ydsClient.useGetOptimizationCandidates(
    { portfolioId: portfolioId ?? '' },
    {
      query: {
        enabled: Boolean(portfolioId),
        staleTime: 5 * 60 * 1_000,
        refetchInterval: 10_000,
      },
    },
  );

  const response = query.data;
  const candidatesResponse =
    response && response.status === 200
      ? (response.data as OptimizationCandidatesResponse)
      : undefined;

  const candidates = candidatesResponse?.data ?? [];

  const optimizationSuggestions = candidates
    .map(mapCandidateToSuggestion)
    .filter(
      (candidate): candidate is OptimizationSuggestion => candidate !== null,
    )
    .slice(0, 3);

  return {
    optimizationSuggestions,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
  };
};
