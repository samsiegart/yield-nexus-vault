import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { usePortfolioPositions } from '@/hooks/usePortfolioPositions';
import { useAgoric } from '@agoric/react-components';
import { usePortfolioStore } from '@/store';
import { useToast } from '@/hooks/use-toast';
import { usePortfolioBalance } from '@/hooks/usePortfolioBalance';
import { useInstruments } from '@/hooks/useInstruments';
import PortfolioChangesSummary from '@/components/shared/PortfolioChangesSummary';
import ProgressView from '@/components/shared/ProgressView';
import SuccessContent from '@/components/shared/SuccessContent';
import Divider from '@/components/ui/divider';
import type { OptimizationSuggestion } from '@/hooks/useOptimizationSuggestions';
import type { SelectedStrategy } from '@/types/portfolio';

type ApplyOptimizationState = 'summary' | 'progress' | 'success';

interface ApplyOptimizationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestion: OptimizationSuggestion | null;
}

const ApplyOptimizationModal: React.FC<ApplyOptimizationModalProps> = ({
  open,
  onOpenChange,
  suggestion,
}) => {
  const { toast } = useToast();
  const { walletConnection } = useAgoric();
  const { data } = usePortfolioStore();
  const { positions: unifiedPositions } = usePortfolioPositions();
  const portfolioBalance = usePortfolioBalance();
  const { instruments } = useInstruments();
  const [state, setState] = useState<ApplyOptimizationState>('summary');

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setState('summary');
    }
  }, [open]);

  if (!suggestion) return null;

  // Build the current allocations map (based on actual balances)
  const currentAllocations: Record<string, number> = {};
  unifiedPositions.forEach(position => {
    currentAllocations[position.key] = position.actualAllocation;
  });

  // Build the target allocations after applying the suggestion
  const targetAllocations: Record<string, number> = { ...currentAllocations };

  // Calculate the new allocations based on the suggestion
  // The suggestion tells us to move `percent` from sourceKey to targetKey
  if (suggestion.sourceKey && suggestion.targetKey && suggestion.percent) {
    const sourceAllocation = currentAllocations[suggestion.sourceKey] || 0;
    const targetAllocation = currentAllocations[suggestion.targetKey] || 0;

    // Move the specified percentage from source to target
    targetAllocations[suggestion.sourceKey] = Math.max(
      0,
      sourceAllocation - suggestion.percent,
    );
    targetAllocations[suggestion.targetKey] =
      targetAllocation + suggestion.percent;
  }

  console.debug('[ApplyOptimizationModal]', {
    suggestion,
    currentAllocations,
    targetAllocations,
    unifiedPositions: unifiedPositions.length,
  });

  // Convert to SelectedStrategy format for PortfolioChangesSummary
  const strategies: SelectedStrategy[] = unifiedPositions.map(position => ({
    strategy: {
      key: position.key,
      protocolId: position.strategy.protocolId,
      protocolName: position.strategy.protocolName,
      name: position.strategy.assetSymbol,
      chain: position.strategy.networkName,
    },
    allocation: targetAllocations[position.key] || 0,
  }));

  // If the target strategy is not in the current portfolio, add it
  if (
    suggestion.targetKey &&
    !strategies.some(s => s.strategy.key === suggestion.targetKey)
  ) {
    const targetInstrument = instruments.find(
      inst => inst.id === suggestion.targetKey,
    );
    if (targetInstrument) {
      strategies.push({
        strategy: {
          key: suggestion.targetKey,
          protocolId: targetInstrument.protocol?.id || '',
          protocolName: targetInstrument.protocol?.name || '',
          name: targetInstrument.asset?.symbol || suggestion.targetKey,
          chain: targetInstrument.network?.id || '',
        },
        allocation: targetAllocations[suggestion.targetKey] || 0,
      });
    }
  }

  const handleConfirm = async () => {
    setState('progress');

    if (!walletConnection) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet to continue',
        variant: 'destructive',
      });
      setState('summary');
      return;
    }

    if (!data?.portfolioOfferId) {
      toast({
        title: 'Portfolio Not Found',
        description: 'Unable to find your portfolio.',
        variant: 'destructive',
      });
      setState('summary');
      return;
    }

    try {
      const targetAllocationMap: Record<string, bigint> = {};
      for (const [key, allocation] of Object.entries(targetAllocations)) {
        if (allocation > 0) {
          targetAllocationMap[key] = BigInt(allocation);
        }
      }

      const args = {
        targetAllocation: targetAllocationMap,
        flow: [],
      };

      // Make the offer with promise-based approach
      const offerPromise = new Promise<void>((resolve, reject) => {
        walletConnection.makeOffer(
          {
            source: 'continuing',
            previousOffer: data.portfolioOfferId,
            invitationMakerName: 'MakeUpdatePortfolioInvitation',
          },
          undefined,
          args,
          update => {
            if (update.status === 'error' || update.status === 'rejected') {
              const errorMessage =
                update.data?.message ||
                update.data?.error ||
                update.data ||
                'Transaction failed';
              const errorStr = String(errorMessage).toLowerCase();

              // UNTIL: @https://github.com/agoric-labs/ymax-poc-ui/issues/58
              // Treat "invalid string" error as success
              if (errorStr.includes('invalid string')) {
                resolve();
                return;
              }

              reject(new Error(String(errorMessage)));
            } else if (update.status === 'accepted') {
              resolve();
            }
          },
          Date.now(),
        );
      });

      await offerPromise;
      setState('success');

      toast({
        title: 'Optimization Applied',
        description: 'Your portfolio has been successfully updated.',
        variant: 'default',
      });
    } catch (error) {
      console.error('Failed to apply optimization:', error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      toast({
        title: 'Optimization failed',
        description: errorMessage,
        variant: 'destructive',
      });
      setState('summary');
    }
  };

  const handleClose = () => {
    setState('summary');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-fit max-w-[95vw] max-h-[90vh] overflow-y-auto">
        {state === 'summary' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-medium text-white mb-2">
                Apply Optimization
              </h2>
              <p className="text-sm text-sublabel">{suggestion.title}</p>
            </div>

            <div>
              <PortfolioChangesSummary
                strategies={strategies}
                currentAllocations={currentAllocations}
                showChanges={true}
                initialFunding={portfolioBalance}
              />
              <Divider variant="muted" />
            </div>

            {/* Gas Fees */}
            <div className="flex items-center justify-between">
              <span className="text-sublabel">Gas Fees:</span>
              <span className="text-textSuccess">$0 (Covered by Ymax)</span>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <Button variant="secondary" onClick={() => handleClose()}>
                Back
              </Button>
              <Button onClick={handleConfirm} className="flex-1">
                Rebalance
              </Button>
            </div>
          </div>
        )}

        {state === 'progress' && (
          <ProgressView
            title="Optimization in progress..."
            description={[
              'Your portfolio is being updated.',
              'This may take a few moments.',
            ]}
          />
        )}

        {state === 'success' && (
          <SuccessContent
            title="Optimization Applied!"
            description={[
              'Your portfolio has been successfully optimized.',
              'The changes are now active.',
            ]}
            onReturnToDashboard={handleClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ApplyOptimizationModal;
