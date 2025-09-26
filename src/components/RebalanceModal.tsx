import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ProgressContent from '@/components/ui/progress-content';
import SuccessContent from '@/components/ui/success-content';
import { type UnifiedPosition } from '@/hooks/usePortfolioPositions';
import { stringifyValue } from '@agoric/web-components';
import StrategyDisplay from './ui/strategy-display';
import { ArrowRight } from 'lucide-react';

type RebalanceState = 'form' | 'progress' | 'success';

interface RebalanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRebalance: (
    targetAllocation,
    onSuccess: () => void,
    onError: () => void,
  ) => void;
  positions: UnifiedPosition[];
}

const RebalanceModal: React.FC<RebalanceModalProps> = ({
  open,
  onOpenChange,
  onRebalance,
  positions,
}) => {
  const [state, setState] = useState<RebalanceState>('form');

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setState('form');
    }
  }, [open]);

  const targetAllocation = positions.reduce(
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
          <ProgressContent
            title="Deployment in progress..."
            description={[
              'Your Ymax portfolio is currently under creation.',
              'It may take few minutes to complete.',
            ]}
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

            <div className="space-y-6">
              {/* Positions Header */}
              <div className="flex justify-between items-center text-sm text-slate-400 px-2">
                <span>Positions</span>
                <div className="flex space-x-16">
                  <span>Current</span>
                  <span>Target</span>
                </div>
              </div>

              {/* Positions List */}
              <div className="space-y-3">
                {Object.values(positions).map(position => (
                  <div
                    key={position.key}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-800/30"
                  >
                    {/* Protocol Info */}
                    <StrategyDisplay
                      strategy={{
                        ...position.strategy,
                        name: position.strategy.protocolName,
                        chain: position.strategy.networkName,
                      }}
                    />

                    {/* Current and Target */}
                    <div className="flex items-center space-x-8">
                      <div className="text-right">
                        <div className="text-lg font-medium text-white">
                          {position.actualAllocation.toFixed(0)}%
                        </div>
                      </div>

                      <ArrowRight className="w-4 h-4 text-white/70" />

                      <div className="text-right">
                        <div
                          className="text-lg font-medium"
                          style={{ color: '#5DD4A5' }}
                        >
                          {position.targetAllocation.toFixed(0)}%
                        </div>
                        <div className="text-sm text-slate-400">
                          ${' '}
                          {stringifyValue(
                            (position.balance *
                              BigInt(position.targetAllocation)) /
                              BigInt(100),
                            'nat',
                            6,
                            0,
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Gas Fees */}
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Gas Fees:</span>
                <span className="text-white">$0 (Covered by Ymax)</span>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="px-8"
                >
                  Back
                </Button>
                <Button
                  onClick={handleRebalance}
                  className="flex-1 text-slate-800"
                  style={{ backgroundColor: '#5DD4A5' }}
                >
                  Rebalance
                </Button>
              </div>
            </div>
          </>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-w-2xl ${state !== 'form' ? 'border-none bg-slate-900/95 backdrop-blur-sm' : ''}`}
      >
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
};

export default RebalanceModal;
