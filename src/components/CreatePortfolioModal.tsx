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
import GasFeesDisplay from './shared/GasFeesDisplay';
import TermsOfService from './shared/TermsOfService';
import type { SelectedStrategy } from '@/types/portfolio';
import { formatUsd } from '@/lib/utils';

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

  const renderContent = () => {
    switch (state) {
      case 'progress':
        return (
          <ProgressView
            title="Portfolio Creation in Progress"
            description={[
              'Your portfolio creation request is being sent to your YMax portfolio. This may take a few moments.',
            ]}
          />
        );
      case 'success':
        return (
          <SuccessContent
            title="Portfolio Creation Confirmed"
            description={[
              "Your YMax portfolio is now live. We're orchestrating the bridges, transfers, and other operations needed to automatically move funds to your selected opportunities. This may take up to 30 minutes. You can track progress and view details on your dashboard anytime.",
            ]}
            onReturnToDashboard={handleReturnToDashboard}
          />
        );
      default:
        return (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Review New Portfolio</DialogTitle>
              <DialogDescription>Selected Opportunities</DialogDescription>
            </DialogHeader>

            <PortfolioChangesSummary
              strategies={selectedStrategies}
              initialFunding={initialFunding}
              showChanges={false}
            />

            {/* Summary Info */}
            <div className="flex items-center justify-between">
              <span className="text-sublabel">Deposit Amount:</span>
              <span className="text-white font-semibold">
                {formatUsd(initialFunding)}
              </span>
            </div>

            <GasFeesDisplay />

            {/* Action Buttons */}
            <div className="flex space-x-3">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Back
              </Button>
              <Button onClick={handleConfirm} className="flex-1">
                Confirm
              </Button>
            </div>

            {/* Terms of Service */}
            <TermsOfService />
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pb-2 w-fit max-w-[95vw] overflow-y-visible max-h-[90vh] grid grid-rows-[auto_1fr]">
        <div className="overflow-y-auto min-h-0">{renderContent()}</div>
      </DialogContent>
    </Dialog>
  );
};

export default CreatePortfolioModal;
