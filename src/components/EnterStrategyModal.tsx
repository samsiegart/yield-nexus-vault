import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowRight } from 'lucide-react';
import { usePortfolioStore } from '@/store';
import { BaseStrategy } from '@/types/portfolio';
import { useUSDCBalance } from '@/hooks/useUSDCBalance';
import { stringifyValue } from '@agoric/web-components';
import { AmountInput, useAgoric } from '@agoric/react-components';

interface EnterStrategyModalProps {
  strategy: BaseStrategy | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSourceId?: string;
  defaultAmount?: number;
}

const EnterStrategyModal: React.FC<EnterStrategyModalProps> = ({
  strategy,
  open,
  onOpenChange,
  defaultSourceId,
  defaultAmount,
}) => {
  const { positions, data } = usePortfolioStore();
  const { walletConnection } = useAgoric();
  const [selectedPositionId, setSelectedPositionId] = useState<string | null>(
    null,
  );
  const [amount, setAmount] = useState<bigint>(0n);

  const usdcBalance = useUSDCBalance();

  useEffect(() => {
    if (!open) return;
    if (defaultSourceId) {
      setSelectedPositionId(defaultSourceId);
    } else {
      setSelectedPositionId('wallet');
    }

    if (defaultAmount !== undefined) {
      setAmount(BigInt(defaultAmount * 1_000_000)); // Convert to micro units
    }
  }, [positions, open, defaultSourceId, defaultAmount]);

  const selectedPosition = Object.values(positions).find(
    p => p.key === selectedPositionId,
  );
  const isWallet = selectedPositionId === 'wallet';
  const available = isWallet
    ? usdcBalance
    : (selectedPosition?.data?.netTransfers.value ?? 0n);

  const handleConfirm = () => {
    console.log(
      'Reallocating',
      stringifyValue(amount, 'nat', 6, 2),
      'from',
      selectedPosition?.key,
      'to',
      strategy?.key,
    );

    if (!walletConnection) {
      console.error('Wallet not connected');
      return;
    }

    if (!data?.portfolioOfferId) {
      console.error('Portfolio not found');
      return;
    }

    if (!strategy) {
      console.error('Strategy not found');
      return;
    }

    // Get current target allocations
    const currentTargetAllocations = data.targetAllocations || {};
    console.log('currentTargetAllocations', currentTargetAllocations);

    // Calculate total portfolio value in micro units
    const totalPortfolioValue = Object.values(positions).reduce((sum, pos) => {
      if (pos.data?.netTransfers?.value) {
        return sum + (pos.data.netTransfers.value as bigint);
      }
      return sum;
    }, 0n);

    // Calculate new target allocations
    const newTargetAllocations: Record<string, bigint> = {};

    // Copy existing allocations and ensure all current positions are included
    Object.entries(currentTargetAllocations).forEach(([key, allocation]) => {
      newTargetAllocations[key] = BigInt(allocation);
    });

    // Ensure all current positions are in the target allocations
    Object.values(positions).forEach(position => {
      if (position.data && !(position.key in newTargetAllocations)) {
        // Calculate current allocation as percentage of total portfolio
        const positionValue = position.data.netTransfers.value as bigint;
        const currentAllocation =
          totalPortfolioValue > 0n
            ? Number((positionValue * 10000n) / totalPortfolioValue)
            : 0;
        newTargetAllocations[position.key] = BigInt(
          Math.floor(currentAllocation),
        );
      }
    });

    // Calculate the percentage to move (amount / total portfolio value)
    const percentageToMove =
      totalPortfolioValue > 0n
        ? Number((amount * 100n) / totalPortfolioValue) // Convert to percentage (0-100)
        : 0;

    // Calculate total current allocation value
    const totalCurrentAllocation = Object.values(newTargetAllocations).reduce(
      (sum, allocation) => sum + allocation,
      0n,
    );

    // Reduce the source allocation proportionally
    if (selectedPosition && selectedPosition.key !== 'wallet') {
      const currentSourceAllocation =
        newTargetAllocations[selectedPosition.key] || 0n;
      const sourceReduction = BigInt(
        Math.floor((percentageToMove * Number(totalCurrentAllocation)) / 100),
      );
      newTargetAllocations[selectedPosition.key] =
        currentSourceAllocation > sourceReduction
          ? currentSourceAllocation - sourceReduction
          : 0n;
    }

    // Add or increase the target strategy allocation by the same amount
    const currentTargetAllocation = newTargetAllocations[strategy.key] || 0n;
    const targetIncrease = BigInt(
      Math.floor((percentageToMove * Number(totalCurrentAllocation)) / 100),
    );
    newTargetAllocations[strategy.key] =
      currentTargetAllocation + targetIncrease;

    // Prepare the offer args
    const offerArgs = {
      targetAllocation: newTargetAllocations,
    };

    console.log(offerArgs);

    // Make the offer using continuing offer pattern
    walletConnection.makeOffer(
      {
        source: 'continuing',
        invitationMakerName: 'Rebalance',
        previousOffer: data.portfolioOfferId,
      },
      { give: {} }, // Empty give since we're just reallocating
      offerArgs,
      update => {
        console.log('Reallocation offer update', update);
        if (update.status === 'accepted') {
          console.log('Reallocation successful');
        } else if (update.status === 'error' || update.status === 'rejected') {
          const errorMessage =
            update.data &&
            typeof update.data === 'object' &&
            'message' in update.data
              ? (update.data as { message: string }).message
              : undefined;
          const errorStr = String(errorMessage || '').toLowerCase();

          // UNTIL: @https://github.com/agoric-labs/ymax-poc-ui/issues/58
          // Treat "invalid string" error as success
          if (errorStr.includes('invalid string')) {
            console.log(
              'Reallocation successful (invalid string error treated as success)',
            );
            return;
          }

          console.error('Reallocation failed:', update);
        }
      },
    );

    onOpenChange(false);
    setAmount(0n);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enter {strategy?.protocolName}</DialogTitle>
          <DialogDescription>
            Reallocate funds from an existing position to this opportunity.
          </DialogDescription>
        </DialogHeader>

        {Object.keys(positions).length === 0 && usdcBalance === 0n ? (
          <p>No funding sources available.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <Label className="text-white mb-1 block">Select Position</Label>
              <Select
                value={selectedPositionId ?? undefined}
                onValueChange={setSelectedPositionId}
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600 text-white max-h-64 overflow-y-auto">
                  {/* Wallet Section */}
                  <SelectItem
                    value="wallet"
                    className="flex flex-col text-left py-2"
                  >
                    <span className="mr-2">Agoric Wallet</span>
                    <span className="text-sm text-slate-400">
                      Balance: {stringifyValue(usdcBalance, 'nat', 6, 2)} USDC
                    </span>
                  </SelectItem>
                  <div className="h-px bg-slate-700 my-1" />
                  {/* Positions Section */}
                  {Object.values(positions).map(pos => (
                    <SelectItem
                      key={pos.key}
                      value={pos.key}
                      className="flex flex-col text-left py-2"
                    >
                      <span className="mr-2">{pos.data?.protocol}</span>
                      <span className="text-sm text-slate-400">
                        Balance:{' '}
                        {stringifyValue(
                          pos.data?.netTransfers.value ?? 0n,
                          'nat',
                          6,
                          2,
                        )}{' '}
                        USDC
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="enter-amount" className="text-white">
                Amount (USDC)
              </Label>
              <AmountInput
                decimalPlaces={6}
                value={amount}
                onChange={(value: bigint) => setAmount(value)}
                className="w-full bg-slate-700/50 border border-slate-600 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-md px-3 py-2 text-sm transition-colors"
              />
              <p className="text-xs text-slate-400 mt-1">
                Available: {stringifyValue(available, 'nat', 6, 2)} USDC
              </p>
            </div>
            <Button
              onClick={handleConfirm}
              disabled={amount === 0n || available === 0n}
              className="w-full"
            >
              Confirm Entry
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EnterStrategyModal;
