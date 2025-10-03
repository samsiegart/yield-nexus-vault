import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ProgressView from '@/components/shared/ProgressView';
import SuccessContent from '@/components/shared/SuccessContent';
import { usePortfolioPositions } from '@/hooks/usePortfolioPositions';
import PortfolioChangesSummary from './shared/PortfolioChangesSummary';
import { usePortfolioBalance } from '@/hooks/usePortfolioBalance';
import Divider from './ui/divider';
import GasFeesDisplay from './shared/GasFeesDisplay';

type RebalanceState = 'form' | 'progress' | 'success';

interface RebalanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRebalance: (
    targetAllocation,
    onSuccess: () => void,
    onError: () => void,
  ) => void;
}

const RebalanceModal: React.FC<RebalanceModalProps> = ({
  open,
  onOpenChange,
  onRebalance,
}) => {
  const [state, setState] = useState<RebalanceState>('form');
  const positions = usePortfolioPositions();
  const portfolioBalance = usePortfolioBalance();

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setState('form');
    }
  }, [open]);

  const targetAllocation = positions.positions.reduce(
    (acc: { [key: string]: bigint }, pos) => {
      acc[pos.key] = BigInt(pos.targetAllocation);
      return acc;
    },
    {},
  );

  const handleRebalance = () => {
    setState('progress');
    onRebalance(
      targetAllocation,
      () => setState('success'), // onSuccess
      () => setState('form'), // onError
    );
  };

  const handleReturnToDashboard = () => {
    onOpenChange(false);
    setState('form');
  };

  const renderContent = () => {
    switch (state) {
      case 'progress':
        return (
          <ProgressView
            title="Rebalance Pending"
            description={['Please approve the offer in your wallet.']}
            className="max-w-2xl"
          />
        );
      case 'success':
        return (
          <SuccessContent
            title="Your rebalance is underway"
            description={[
              'Ymax is adjusting your allocations to align with your targets. Head back to the dashboard to monitor progress and view details in Activity.',
            ]}
            onReturnToDashboard={handleReturnToDashboard}
            className="max-w-2xl"
          />
        );
      default:
        return (
          <>
            <DialogHeader>
              <DialogTitle>Rebalance Portfolio</DialogTitle>
              <DialogDescription>
                Click "Rebalance" to shift your positions back to your target
                allocations.
              </DialogDescription>
            </DialogHeader>

            <PortfolioChangesSummary
              strategies={positions.positions.map(p => ({
                strategy: {
                  key: p.key,
                  protocolId: p.strategy.protocolId,
                  protocolName: p.strategy.protocolName,
                  name: p.strategy.assetSymbol,
                  chain: p.strategy.networkId,
                },
                allocation: p.targetAllocation,
              }))}
              currentAllocations={positions.positions.reduce((acc, p) => {
                acc[p.key] = p.actualAllocation;
                return acc;
              }, {})}
              initialFunding={portfolioBalance}
            />

            {/* Gas Fees */}
            <GasFeesDisplay />

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Back
              </Button>
              <Button onClick={handleRebalance} className="flex-1">
                Rebalance
              </Button>
            </div>
          </>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pb-2 w-fit max-w-[95vw] overflow-y-visible max-h-[90vh] grid grid-rows-[auto_1fr]">
        <div className="overflow-y-auto min-h-0 space-y-6">
          {renderContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RebalanceModal;
