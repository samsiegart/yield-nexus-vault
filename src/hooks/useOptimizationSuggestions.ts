import { StrategyKey } from '@/constants/strategies';
import { usePortfolioStore } from '@/store';
import { useEffect, useState } from 'react';

export interface OptimizationSuggestion {
  id: string;
  title: string;
  subtitle: string;
  gain: number;
  sourceKey: StrategyKey | string;
  targetKey: StrategyKey | string;
  percent: number;
}

interface OptimizationCandidateAction {
  kind: string;
  fromPoolId?: string;
  toPoolId?: string;
  amountStable?: number;
  reason?: string;
  impact?: {
    deltaScore?: number;
    deltaMu?: number;
    deltaSigma?: number;
  };
}

interface OptimizationCandidate {
  label: string;
  summary?: string;
  targetWeights?: Record<string, number>;
  actions?: OptimizationCandidateAction[];
}

interface OptimizationCandidateResponse {
  message?: string;
  data?: OptimizationCandidate[];
}

export const useOptimizationSuggestions = (): {
  optimizationSuggestions: OptimizationSuggestion[];
} => {
  const { data } = usePortfolioStore();

  const [optimizationSuggestions, setOptimizationSuggestions] = useState<
    OptimizationSuggestion[]
  >([]);

  const portfolioId = data?.portfolioOfferId ?? null;

  // TODO handle data service and current portfolio globally
  const resolvedPortfolioId = portfolioId ?? 'mock-1';
  const endpoint = `https://ymax-data-service.agoric-core.workers.dev/optimization/candidates?portfolioId=${encodeURIComponent(
    resolvedPortfolioId,
  )}`;

  useEffect(() => {
    const controller = new AbortController();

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
          (primaryAction.impact?.deltaMu ?? 0) *
            (primaryAction.amountStable ?? 0),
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

    const fetchCandidates = async () => {
      try {
        const response = await fetch(endpoint, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch optimization candidates: ${response.status}`,
          );
        }

        const payload =
          (await response.json()) as OptimizationCandidateResponse;
        const parsedSuggestions = (payload.data ?? [])
          .map(mapCandidateToSuggestion)
          .filter(
            (candidate): candidate is OptimizationSuggestion => !!candidate,
          );

        setOptimizationSuggestions(parsedSuggestions);
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          return;
        }
        console.error('[useOptimizationSuggestions]', error);
      }
    };

    fetchCandidates();

    return () => {
      controller.abort();
    };
  }, [endpoint]);

  useEffect(() => {
    // Context needed for the optimization query implementation
    console.log('[useOptimizationSuggestions] portfolioId', portfolioId);
  }, [portfolioId]);

  return {
    optimizationSuggestions,
  };
};
