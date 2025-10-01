import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import type { GetPortfoliosPortfolioIdActivity200OneFlowsItem } from '@/services/yds/mainnet/schemas';
import { FlowStatusBadge } from '@/components/FlowStatusBadge';

interface FlowTableRowProps {
  flow: GetPortfoliosPortfolioIdActivity200OneFlowsItem;
}

export const FlowTableRow: React.FC<FlowTableRowProps> = ({ flow }) => {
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

  return (
    <tr className="border-b border-slate-700 hover:bg-slate-700/50">
      <td className="py-3 pr-4 text-slate-300 font-mono text-xs">
        {flow.flowKey}
      </td>
      <td className="py-3 pr-4 text-slate-300">{getFlowTitle(flow)}</td>
      <td className="py-3 pr-4 text-slate-300 max-w-md">
        <div className="truncate" title={getFlowDescription(flow)}>
          {getFlowDescription(flow)}
        </div>
      </td>
      <td className="py-3 pr-4 text-slate-300">{getTimestamp(flow)}</td>
      <td className="py-3 pr-4">
        <FlowStatusBadge state={flow.state} />
      </td>
    </tr>
  );
};
