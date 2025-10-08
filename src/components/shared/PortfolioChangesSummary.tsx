import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { SelectedStrategy } from '@/types/portfolio';
import { stringifyValue } from '@agoric/web-components';
import StrategyDisplay from '@/components/shared/StrategyDisplay';
import ChainIcon from '@/components/shared/ChainIcon';
import { usePurse } from '@/hooks/usePurse';
import { useAgoric } from '@agoric/react-components';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import Divider from '@/components/ui/divider';

interface PortfolioChangesSummaryProps {
  strategies: SelectedStrategy[];
  currentAllocations?: Record<string, number>; // strategy key -> current allocation percentage
  initialFunding: bigint;
  depositAmount?: bigint; // Optional deposit amount to add to target amounts
  withdrawAmount?: bigint; // Optional withdraw amount to subtract from target amounts
  showChanges?: boolean; // If false, only show target allocations
}

const PortfolioChangesSummary: React.FC<PortfolioChangesSummaryProps> = ({
  strategies,
  currentAllocations,
  initialFunding,
  depositAmount,
  withdrawAmount,
  showChanges = true,
}) => {
  const { address } = useAgoric();
  const usdcPurse = usePurse('usdc');
  const walletBalance =
    (usdcPurse?.currentAmount.value as bigint | undefined) ?? 0n;
  const formatUsd = (amount: bigint) =>
    `$${stringifyValue(amount, 'nat', 6, 2)}`;

  const renderWalletWithdrawalTable = () => {
    if (!withdrawAmount || !address) {
      return null;
    }

    return (
      <>
        <TableHeader>
          <TableRow>
            <TableHead>Withdraw To</TableHead>
            <TableHead className="px-6">Before</TableHead>
            <TableHead className="px-2"></TableHead>
            <TableHead className="px-6">After</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {/* Withdraw To Column */}
            <TableCell className="px-6 py-4">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-3 cursor-pointer">
                    <ChainIcon chainId="agoric" chainName="Agoric" />
                    <div className="flex flex-col">
                      <span className="font-semibold text-white">
                        Agoric Wallet
                      </span>
                      <span className="text-table-text text-sm">
                        {address
                          ? `${address.slice(0, 8)}...${address.slice(-6)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-mono text-xs">{address}</p>
                </TooltipContent>
              </Tooltip>
            </TableCell>
            {/* Before Column */}
            <TableCell className="px-6 py-4">
              <div className="flex flex-col items-start">
                <span className="text-table-text text-sm">
                  {formatUsd(walletBalance)}
                </span>
              </div>
            </TableCell>
            {/* Arrow Column */}
            <TableCell className="px-2 py-4">
              <div className="flex flex-col items-center">
                <ArrowRight className="w-4 h-4 text-white/70" />
                <span className="text-sm text-table-text mt-1">
                  +{formatUsd(withdrawAmount)}
                </span>
              </div>
            </TableCell>
            {/* After Column */}
            <TableCell className="px-6 py-4">
              <div className="flex flex-col items-start">
                <span className="font-semibold text-textActivated">
                  {formatUsd(walletBalance + withdrawAmount)}
                </span>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </>
    );
  };

  return (
    <div>
      <Table variant="lined">
        <TableHeader>
          <TableRow>
            <TableHead>Allocation</TableHead>
            {showChanges && <TableHead className="px-6">Before</TableHead>}
            {showChanges && <TableHead className="px-2"></TableHead>}
            <TableHead className="px-6">
              {showChanges ? 'After' : 'Target'}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {strategies.map(strategy => {
            const currentAllocation =
              currentAllocations?.[strategy.strategy.key] || 0;

            // Calculate final funding after deposit/withdraw
            const finalFunding =
              initialFunding + (depositAmount || 0n) - (withdrawAmount || 0n);
            const isWithdraw = withdrawAmount && withdrawAmount > 0n;

            let targetAmount: bigint;
            if (isWithdraw) {
              // For withdraw: proportional reduction from current amounts
              const currentAmount =
                (initialFunding * BigInt(Math.round(currentAllocation))) / 100n;
              targetAmount =
                initialFunding > 0n
                  ? (currentAmount * finalFunding) / initialFunding
                  : 0n;
            } else {
              // For deposit: maintain target allocation
              targetAmount =
                (finalFunding * BigInt(strategy.allocation)) / 100n;
            }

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
                      <div className="flex flex-col items-start">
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
                      <div className="flex flex-col items-center">
                        <ArrowRight className="w-4 h-4 text-white/70" />
                        <span className="text-sm text-table-text mt-1">
                          {targetAmount < currentAmount ? '-' : '+'}
                          {targetAmount < currentAmount
                            ? formatUsd(currentAmount - targetAmount)
                            : formatUsd(targetAmount - currentAmount)}
                        </span>
                      </div>
                    </TableCell>
                  </>
                )}

                {/* Target/Allocation Column */}
                <TableCell className="px-6 py-4">
                  <div className="flex flex-col items-start">
                    <span className="font-semibold text-textActivated">
                      {isWithdraw
                        ? finalFunding > 0n
                          ? ((targetAmount * 100n) / finalFunding).toString() +
                            '%'
                          : '0.0%'
                        : strategy.allocation.toFixed(1) + '%'}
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
        {renderWalletWithdrawalTable()}
      </Table>
      <Divider variant="muted" />
    </div>
  );
};

export default PortfolioChangesSummary;
