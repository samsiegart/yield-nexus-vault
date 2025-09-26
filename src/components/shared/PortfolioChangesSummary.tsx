import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { SelectedStrategy } from '@/types/portfolio';
import { stringifyValue } from '@agoric/web-components';
import { capitalize } from '@/lib/utils';
import NetworkDisplay from './NetworkDisplay';
import TruncatedText from './TruncatedText';
import ApyDisplay from './ApyDisplay';
import ProtocolIcon from './ProtocolIcon';
import { Badge } from '@/components/ui/badge';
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
  currentAllocations: Record<string, number>; // strategy key -> current allocation percentage
  initialFunding: bigint;
}

const PortfolioChangesSummary: React.FC<PortfolioChangesSummaryProps> = ({
  strategies,
  currentAllocations,
  initialFunding,
}) => {
  const formatUsd = (amount: bigint) => `$${stringifyValue(amount, 'nat', 6)}`;

  return (
    <Table variant="lined">
      <TableHeader>
        <TableRow>
          <TableHead>Positions</TableHead>
          <TableHead>Current</TableHead>
          <TableHead></TableHead>
          <TableHead>Target</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {strategies.map(strategy => {
          const currentAllocation =
            currentAllocations[strategy.strategy.key] || 0;
          const targetAmount =
            (initialFunding * BigInt(strategy.allocation)) / 100n;
          const currentAmount =
            (initialFunding * BigInt(Math.round(currentAllocation))) / 100n;

          return (
            <TableRow key={strategy.strategy.key}>
              {/* Positions Column */}
              <TableCell className="px-6 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <ProtocolIcon
                    protocolId={strategy.strategy.protocolId}
                    protocolName={capitalize(
                      strategy.strategy.protocolName || '',
                    )}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-white font-semibold truncate">
                        {capitalize(strategy.strategy.protocolName || '')}
                      </span>
                      <Badge
                        variant="apy"
                        className="uppercase tracking-wide text-xs font-bold"
                      >
                        <ApyDisplay strategyKey={strategy.strategy.key} />
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sublabel text-sm mt-1">
                      <TruncatedText text={strategy.strategy.name} />
                      <span className="text-divider">|</span>
                      <NetworkDisplay
                        chainId={strategy.strategy.chain}
                        chainName={capitalize(strategy.strategy.chain)}
                      />
                    </div>
                  </div>
                </div>
              </TableCell>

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

              {/* Target Column */}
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
