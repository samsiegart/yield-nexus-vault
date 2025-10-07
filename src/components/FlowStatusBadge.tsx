import React from 'react';
import { Badge } from '@/components/ui/badge';
import type { GetPortfoliosPortfolioIdActivity200OneFlowsItem } from '@/services/yds/mainnetYmax1/schemas';

interface FlowStatusBadgeProps {
  state: GetPortfoliosPortfolioIdActivity200OneFlowsItem['state'];
}

type BadgeVariant = 'info' | 'warning' | 'success' | 'error' | 'secondary';

interface StatusConfig {
  label: string;
  variant: BadgeVariant;
  pulseClass?: string;
  showPulse?: boolean;
}

const statusConfigs: Record<string, StatusConfig> = {
  run: {
    label: 'Running',
    variant: 'info',
    pulseClass: 'bg-textInfo',
    showPulse: true,
  },
  undo: {
    label: 'Rolling Back',
    variant: 'warning',
    pulseClass: 'bg-textWarning',
    showPulse: true,
  },
  done: {
    label: 'Completed',
    variant: 'success',
  },
  fail: {
    label: 'Failed',
    variant: 'error',
  },
};

export const FlowStatusBadge: React.FC<FlowStatusBadgeProps> = ({ state }) => {
  const config = statusConfigs[state] || {
    label: state,
    variant: 'secondary' as BadgeVariant,
  };

  const { label, variant, pulseClass, showPulse } = config;

  return (
    <Badge variant={variant}>
      {showPulse && pulseClass && (
        <div
          className={`w-2 h-2 ${pulseClass} rounded-full mr-2 animate-pulse`}
        ></div>
      )}
      {label}
    </Badge>
  );
};
