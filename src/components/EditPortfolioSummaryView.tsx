import React, { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import type { SelectedStrategy } from '@/types/portfolio';
import PortfolioChangesSummary from '@/components/shared/PortfolioChangesSummary';
import { stringifyValue } from '@agoric/web-components';
import Divider from './ui/divider';

interface EditPortfolioSummaryViewProps {
  selectedStrategies: SelectedStrategy[];
  actualAllocationByKey: Record<string, number>;
  actualBalanceByKey: Record<string, bigint>;
  originalPositions: Array<{
    key: string;
    strategy: {
      protocolId: string;
      protocolName: string;
      networkId: string;
    };
  }>;
  onConfirm: () => void;
  onBack: () => void;
}

const EditPortfolioSummaryView: React.FC<EditPortfolioSummaryViewProps> = ({
  selectedStrategies,
  actualAllocationByKey,
  actualBalanceByKey,
  originalPositions,
  onConfirm,
  onBack,
}) => {
  // Calculate total portfolio value from actual balances
  const totalPortfolioValue = Object.values(actualBalanceByKey).reduce(
    (sum, balance) => sum + balance,
    0n,
  );

  // Use actual current allocations instead of changed strategies
  const currentAllocations = actualAllocationByKey;

  // Create a comprehensive list of strategies to show, including removed ones
  const allStrategiesToShow = useMemo(() => {
    const strategiesMap = new Map();

    // Add selected strategies (including those with 0% allocation)
    selectedStrategies.forEach(strategy => {
      strategiesMap.set(strategy.strategy.key, {
        strategy: strategy.strategy,
        allocation: strategy.allocation,
      });
    });

    // Add removed strategies (those not in selectedStrategies but in current portfolio)
    originalPositions.forEach(position => {
      if (!selectedStrategies.some(s => s.strategy.key === position.key)) {
        // This is a removed strategy
        const currentAllocation = actualAllocationByKey[position.key] || 0;
        if (currentAllocation > 0) {
          strategiesMap.set(position.key, {
            strategy: {
              key: position.key,
              protocolId: position.strategy.protocolId,
              protocolName: position.strategy.protocolName,
              name: position.strategy.protocolName,
              chain: position.strategy.networkId,
            },
            allocation: 0, // Removed strategies have 0% target
          });
        }
      }
    });

    return Array.from(strategiesMap.values());
  }, [selectedStrategies, actualAllocationByKey, originalPositions]);

  const formatUsd = (amount: bigint) => `$${stringifyValue(amount, 'nat', 6)}`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-heading text-white">
          Rebalance Portfolio
        </h2>
        <p className="text-sublabel mt-1">
          Review your portfolio allocation changes before confirming
        </p>
      </div>

      <div>
        {/* Portfolio Changes Table */}
        <PortfolioChangesSummary
          strategies={allStrategiesToShow}
          currentAllocations={currentAllocations}
          initialFunding={totalPortfolioValue}
        />

        <Divider variant="muted" />
      </div>

      {/* Total Value */}
      <div className="flex items-center justify-between">
        <span className="text-sublabel">Total Value:</span>
        <span className="text-3xl font-heading text-white">
          {formatUsd(totalPortfolioValue)}
        </span>
      </div>

      {/* Gas Fees */}
      <div className="flex items-center justify-between">
        <span className="text-sublabel">Gas Fees:</span>
        <span className="text-textSuccess">$0 (Covered by Ymax)</span>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 pt-1">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button className="flex-1" onClick={onConfirm}>
          Confirm Changes
        </Button>
      </div>
    </div>
  );
};

export default EditPortfolioSummaryView;
