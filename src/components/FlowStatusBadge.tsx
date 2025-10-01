import React from 'react';
import { Badge } from '@/components/ui/badge';
import type { GetPortfoliosPortfolioIdActivity200OneFlowsItem } from '@/services/yds/mainnet/schemas';

interface FlowStatusBadgeProps {
  state: GetPortfoliosPortfolioIdActivity200OneFlowsItem['state'];
}

interface StatusConfig {
  label: string;
  color: string;
  showPulse?: boolean;
}

const statusConfigs: Record<string, StatusConfig> = {
  run: {
    label: 'Running',
    color: 'blue',
    showPulse: true,
  },
  undo: {
    label: 'Rolling Back',
    color: 'yellow',
    showPulse: true,
  },
  done: {
    label: 'Completed',
    color: 'green',
  },
  fail: {
    label: 'Failed',
    color: 'red',
  },
};

export const FlowStatusBadge: React.FC<FlowStatusBadgeProps> = ({ state }) => {
  const config = statusConfigs[state] || {
    label: state,
    color: 'slate',
  };

  const { label, color, showPulse } = config;

  return (
    <Badge
      variant="secondary"
      className={`bg-${color}-500/20 text-${color}-400 border-${color}-500/30`}
    >
      {showPulse && (
        <div
          className={`w-2 h-2 bg-${color}-500 rounded-full mr-2 animate-pulse`}
        ></div>
      )}
      {label}
    </Badge>
  );
};
