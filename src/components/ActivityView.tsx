import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Clock } from 'lucide-react';
import { usePortfolioActivity } from '@/hooks/usePortfolioActivity';
import type { GetPortfoliosPortfolioIdActivity200OneFlowsItem } from '@/services/yds/mainnet/schemas';
import { formatDistanceToNow } from 'date-fns';
import { FlowTableRow } from '@/components/FlowTableRow';
import { FlowStatusBadge } from '@/components/FlowStatusBadge';
import { LoadingState, ErrorState } from '@/components/shared/DataState';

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
      // Handle camelCase and PascalCase but preserve acronyms like CCTP
      const result = flowType
        // Split on transitions from lowercase to uppercase (e.g., unwindCCTP -> unwind CCTP)
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        // Split on transitions from multiple caps to a lowercase (e.g., CCTPTransfer -> CCTP Transfer)
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        // Capitalize first letter
        .replace(/^./, str => str.toUpperCase());

      return result;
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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <LoadingState
            title="Loading Activity"
            message="Fetching portfolio activity..."
          />
        </CardContent>
      </Card>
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
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Clock className="w-8 h-8 mx-auto mb-3 text-sublabel" />
            <p className="text-sublabel text-sm">
              No portfolio activity yet. Activity will appear here when you make
              deposits, withdrawals, or rebalances.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ErrorState
            title="Unable to load activity"
            message={
              error instanceof Error
                ? error.message
                : 'Failed to load portfolio activity. Please try again later.'
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {inProgressFlows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="w-6 h-6" />
              <span>In Progress</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 mt-4">
            {inProgressFlows.map(flow => (
              <div
                key={flow.flowKey}
                className="bg-page-bg border border-borderCard rounded-lg p-4"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-white font-medium">
                      {getFlowTitle(flow)}
                    </h3>
                    <p className="text-sublabel/60 text-sm">
                      {getTimestamp(flow)}
                    </p>
                    <p className="text-table-text text-sm mt-1">
                      {getFlowDescription(flow)}
                    </p>
                  </div>
                  <FlowStatusBadge state={flow.state} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {(completedFlows.length > 0 || failedFlows.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Activity</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flow ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...failedFlows, ...completedFlows].map(flow => (
                  <FlowTableRow key={flow.flowKey} flow={flow} />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ActivityView;
