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
import PortfolioChangesSummary from './shared/PortfolioChangesSummary';
import Divider from './ui/divider';
import type { SelectedStrategy } from '@/types/portfolio';
import { stringifyValue } from '@agoric/web-components';

type CreatePortfolioState = 'form' | 'progress' | 'success';

interface CreatePortfolioModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedStrategies: SelectedStrategy[];
  initialFunding: bigint;
  onConfirm: (onSuccess: () => void, onError: () => void) => void;
}

const CreatePortfolioModal: React.FC<CreatePortfolioModalProps> = ({
  open,
  onOpenChange,
  selectedStrategies,
  initialFunding,
  onConfirm,
}) => {
  const [state, setState] = useState<CreatePortfolioState>('form');

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setState('form');
    }
  }, [open]);

  const handleConfirm = () => {
    setState('progress');
    onConfirm(
      () => setState('success'), // onSuccess
      () => setState('form'), // onError - go back to form
    );
  };

  const handleReturnToDashboard = () => {
    onOpenChange(false);
    setState('form');
  };

  const formatUsd = (amount: bigint) => `$${stringifyValue(amount, 'nat', 6)}`;

  const renderContent = () => {
    switch (state) {
      case 'progress':
        return (
          <ProgressView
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
            title="Congratulations!"
            description={[
              'Your Ymax portfolio has been created and funds are being deployed to your positions. Head back to the dashboard to monitor progress and view details in Activity.',
            ]}
            onReturnToDashboard={handleReturnToDashboard}
          />
        );
      default:
        return (
          <>
            <DialogHeader>
              <DialogTitle>Portfolio Summary</DialogTitle>
              <DialogDescription>
                Review your portfolio allocation before confirming
              </DialogDescription>
            </DialogHeader>

            <PortfolioChangesSummary
              strategies={selectedStrategies}
              initialFunding={initialFunding}
              showChanges={false}
            />

            <Divider variant="muted" className="-mt-4" />

            {/* Summary Info */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sublabel">Total Amount:</span>
                <span className="text-white font-semibold">
                  {formatUsd(initialFunding)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sublabel">Gas Fees:</span>
                <span className="text-textSuccess">$0 (Covered by Ymax)</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Back
              </Button>
              <Button onClick={handleConfirm} className="flex-1">
                Confirm Portfolio Creation
              </Button>
            </div>
          </>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-fit max-w-[95vw] max-h-[90vh] overflow-y-auto">
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
};

export default CreatePortfolioModal;
