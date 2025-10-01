import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import { usePortfolioActivity } from '@/hooks/usePortfolioActivity';
import type { GetPortfoliosPortfolioIdActivity200OneFlowsItem } from '@/services/yds/mainnet/schemas';
import { formatDistanceToNow } from 'date-fns';

const ActivityView: React.FC = () => {
  const {
    inProgressFlows,
    completedFlows,
    failedFlows,
    isLoading,
    isError,
    error,
  } = usePortfolioActivity();

  console.log('[ActivityView] activity data:', {
    inProgressFlows,
    completedFlows,
    failedFlows,
    isLoading,
    isError,
    error,
  });

  const getFlowTitle = (
    flow: GetPortfoliosPortfolioIdActivity200OneFlowsItem,
  ): string => {
    const details = flow.statusDetails as Record<string, unknown>;
    const flowType = details?.how || 'Transaction';

    if (typeof flowType === 'string') {
      return flowType
        .split(/(?=[A-Z])/)
        .join(' ')
        .replace(/^./, str => str.toUpperCase());
    }

    return 'Portfolio Transaction';
  };

  const getFlowDescription = (
    flow: GetPortfoliosPortfolioIdActivity200OneFlowsItem,
  ): string => {
    if (flow.details) {
      return flow.details;
    }

    const statusDetails = flow.statusDetails as Record<string, unknown>;

    if (flow.state === 'fail' && statusDetails.error) {
      return `Failed: ${statusDetails.error}`;
    }

    if (flow.state === 'run' && statusDetails.how) {
      return `Running: ${statusDetails.how}`;
    }

    if (flow.state === 'undo' && statusDetails.how) {
      return `Rolling back: ${statusDetails.how}`;
    }

    if (statusDetails.step !== undefined) {
      return `Step ${statusDetails.step}`;
    }

    return flow.flowKey;
  };

  const getTimestamp = (
    flow: GetPortfoliosPortfolioIdActivity200OneFlowsItem,
  ): string => {
    try {
      const date = new Date(flow.lastUpdatedAt * 1000);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return 'Recently';
    }
  };

  const getStatusBadge = (
    flow: GetPortfoliosPortfolioIdActivity200OneFlowsItem,
  ) => {
    switch (flow.state) {
      case 'run':
        return (
          <Badge
            variant="secondary"
            className="bg-blue-500/20 text-blue-400 border-blue-500/30"
          >
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
            Running
          </Badge>
        );
      case 'undo':
        return (
          <Badge
            variant="secondary"
            className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
          >
            <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2 animate-pulse"></div>
            Rolling Back
          </Badge>
        );
      case 'done':
        return (
          <Badge
            variant="secondary"
            className="bg-green-500/20 text-green-400 border-green-500/30"
          >
            Completed
          </Badge>
        );
      case 'fail':
        return (
          <Badge
            variant="secondary"
            className="bg-red-500/20 text-red-400 border-red-500/30"
          >
            Failed
          </Badge>
        );
      default:
        return (
          <Badge
            variant="secondary"
            className="bg-slate-500/20 text-slate-400 border-slate-500/30"
          >
            {flow.state}
          </Badge>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-white flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>Loading Activity...</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-400">Fetching portfolio activity...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasNoActivity =
    !isLoading &&
    !isError &&
    inProgressFlows.length === 0 &&
    completedFlows.length === 0 &&
    failedFlows.length === 0;

  if (hasNoActivity) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-white flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>Activity</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-400">
              No portfolio activity yet. Activity will appear here when you make
              deposits, withdrawals, or rebalances.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-white">Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-400">
              Failed to load portfolio activity. Please try again later.
            </p>
            {error && (
              <pre className="mt-2 text-xs text-slate-500 overflow-auto">
                {error instanceof Error ? error.message : String(error)}
              </pre>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {inProgressFlows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-white flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>In Progress</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {inProgressFlows.map(flow => (
              <div
                key={flow.flowKey}
                className="bg-slate-900/50 border border-slate-700 rounded-lg p-4"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-white font-medium">
                      {getFlowTitle(flow)}
                    </h3>
                    <p className="text-slate-400 text-sm">
                      {getTimestamp(flow)}
                    </p>
                    <p className="text-slate-300 text-sm mt-1">
                      {getFlowDescription(flow)}
                    </p>
                  </div>
                  {getStatusBadge(flow)}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {(completedFlows.length > 0 || failedFlows.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-white">Transaction History</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-left">
                  <th className="py-3 pr-4">Flow ID</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Details</th>
                  <th className="py-3 pr-4">Time</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {[...failedFlows, ...completedFlows].map(flow => (
                  <tr
                    key={flow.flowKey}
                    className="border-b border-slate-700 hover:bg-slate-700/50"
                  >
                    <td className="py-3 pr-4 text-slate-300 font-mono text-xs">
                      {flow.flowKey}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {getFlowTitle(flow)}
                    </td>
                    <td className="py-3 pr-4 text-slate-300 max-w-md">
                      <div
                        className="truncate"
                        title={getFlowDescription(flow)}
                      >
                        {getFlowDescription(flow)}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {getTimestamp(flow)}
                    </td>
                    <td className="py-3 pr-4">{getStatusBadge(flow)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ActivityView;
