import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { SelectedStrategy } from '@/types/portfolio';
import { stringifyValue } from '@agoric/web-components';
import StrategyDisplay from '@/components/shared/StrategyDisplay';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PortfolioChangesSummaryProps {
  strategies: SelectedStrategy[];
  currentAllocations?: Record<string, number>; // strategy key -> current allocation percentage
  initialFunding: bigint;
  depositAmount?: bigint; // Optional deposit amount to add to target amounts
  showChanges?: boolean; // If false, only show target allocations
}

const PortfolioChangesSummary: React.FC<PortfolioChangesSummaryProps> = ({
  strategies,
  currentAllocations,
  initialFunding,
  depositAmount,
  showChanges = true,
}) => {
  const formatUsd = (amount: bigint) => `$${stringifyValue(amount, 'nat', 6)}`;

  return (
    <Table variant="lined">
      <TableHeader>
        <TableRow>
          <TableHead>Allocation</TableHead>
          {showChanges && <TableHead>Before</TableHead>}
          {showChanges && <TableHead></TableHead>}
          <TableHead>{showChanges ? 'After' : 'Target'}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {strategies.map(strategy => {
          const currentAllocation =
            currentAllocations?.[strategy.strategy.key] || 0;
          const totalFunding = initialFunding + (depositAmount || 0n);
          const targetAmount =
            (totalFunding * BigInt(strategy.allocation)) / 100n;
          const currentAmount =
            (initialFunding * BigInt(Math.round(currentAllocation))) / 100n;

          return (
            <TableRow key={strategy.strategy.key}>
              {/* Positions Column */}
              <TableCell className="px-6 py-4">
                <StrategyDisplay strategy={strategy.strategy} />
              </TableCell>

              {showChanges && (
                <>
                  {/* Current Column */}
                  <TableCell className="px-6 py-4">
                    <div className="flex flex-col items-end">
                      <span className="text-white font-semibold">
                        {currentAllocation.toFixed(1)}%
                      </span>
                      <span className="text-sm text-table-text">
                        {formatUsd(currentAmount)}
                      </span>
                    </div>
                  </TableCell>

                  {/* Arrows Column */}
                  <TableCell className="px-2 py-4">
                    <ArrowRight className="w-4 h-4 text-white/70" />
                  </TableCell>
                </>
              )}

              {/* Target/Allocation Column */}
              <TableCell className="px-6 py-4">
                <div className="flex flex-col items-end">
                  <span className="font-semibold text-textActivated">
                    {strategy.allocation.toFixed(1)}%
                  </span>
                  <span className="text-table-text text-sm">
                    {formatUsd(targetAmount)}
                  </span>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};

export default PortfolioChangesSummary;
