import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import Icon from '@/components/ui/icon';
import { useAgoric, AmountInput } from '@agoric/react-components';
import { usePortfolioStore } from '@/store';
import { useToast } from '@/hooks/use-toast';
import { usePurse } from '@/hooks/usePurse';
import { stringifyValue } from '@agoric/web-components';
import UsdcTooltip from '@/components/shared/UsdcTooltip';
import ProgressView from '@/components/shared/ProgressView';
import PortfolioChangesSummary from '@/components/shared/PortfolioChangesSummary';
import SuccessContent from '@/components/shared/SuccessContent';
import { usePortfolioPositions } from '@/hooks/usePortfolioPositions';
import { usePortfolioBalance } from '@/hooks/usePortfolioBalance';
import { useWalletManager } from '@/hooks/useWalletManager';
import GasFeesDisplay from './shared/GasFeesDisplay';

type WithdrawStep = 'input' | 'confirmation' | 'progress' | 'success';

export default function QuickWithdrawDialog() {
  const [open, setOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<bigint | undefined>(
    undefined,
  );
  const [currentStep, setCurrentStep] = useState<WithdrawStep>('input');

  const { walletConnection } = useAgoric();
  const { data: { portfolioOfferId } = {} } = usePortfolioStore();
  const { toast } = useToast();
  const usdcPurse = usePurse('usdc');
  const { positions } = usePortfolioPositions();
  const portfolioBalance = usePortfolioBalance();
  const { address } = useWalletManager();

  // Calculate available balance for withdrawal (portfolio balance)
  const availableBalance = portfolioBalance ?? 0n;

  // Helper function to format USD amounts
  const formatUsd = (amount: bigint) => `$${stringifyValue(amount, 'nat', 6)}`;

  // Validation
  const hasInsufficientBalance =
    withdrawAmount !== undefined && withdrawAmount > availableBalance;

  const handleMaxClick = () => {
    setWithdrawAmount(availableBalance);
  };

  const handleClose = () => {
    setOpen(false);
    setCurrentStep('input');
    setWithdrawAmount(undefined);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Dialog is being closed, reset state
      handleClose();
    } else {
      // Dialog is being opened, just set open state
      setOpen(true);
    }
  };

  const handleProceed = () => {
    if (!withdrawAmount) return;

    if (!walletConnection) {
      toast({
        title: 'Wallet not connected',
        description: 'Please connect your wallet first.',
        variant: 'destructive',
      });
      return;
    }

    if (withdrawAmount === 0n) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a non-zero amount.',
        variant: 'destructive',
      });
      return;
    }

    if (hasInsufficientBalance) {
      toast({
        title: 'Insufficient balance',
        description: 'Insufficient balance for selected amount',
        variant: 'destructive',
      });
      return;
    }

    if (!portfolioOfferId) {
      toast({
        title: 'Portfolio Not Found',
        description:
          'A portfolio must be created before making a quick withdraw.',
        variant: 'destructive',
      });
      return;
    }

    // Move to confirmation step
    setCurrentStep('confirmation');
  };

  const handleConfirmWithdraw = async () => {
    if (!withdrawAmount) return;

    console.log(
      `Withdrawing $${stringifyValue(withdrawAmount, 'nat', 6, 2)} USDC`,
    );

    const USDCBrand = usdcPurse?.brand;
    if (!USDCBrand) {
      toast({
        title: 'Missing brand',
        description: 'Required brand (USDC) is not available in purses.',
        variant: 'destructive',
      });
      return;
    }

    // Move to progress step
    setCurrentStep('progress');

    const offerId = Date.now();
    const usdcAmount = {
      brand: USDCBrand as Brand<'nat'>,
      value: withdrawAmount,
    };

    try {
      const offerPromise = new Promise<void>((resolve, reject) => {
        const offerSpec = {
          source: 'continuing',
          invitationMakerName: 'Withdraw',
          previousOffer: portfolioOfferId,
        };

        const proposal = {
          give: {},
          want: { Cash: usdcAmount },
        };

        walletConnection.makeOffer(
          offerSpec,
          proposal,
          {}, // no offer args for withdraw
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

              reject(new Error(errorMessage));
            } else if (update.status === 'seated') {
              resolve();
            }
          },
          offerId,
        );
      });

      await offerPromise;

      toast({
        title: 'Withdrawal Confirmed',
        description: 'Your withdrawal has been successfully submitted.',
        variant: 'success',
      });

      setCurrentStep('success');
    } catch (error) {
      console.error('Withdrawal failed:', error);
      toast({
        title: 'Withdrawal Failed',
        description:
          error instanceof Error ? error.message : 'Transaction failed',
        variant: 'destructive',
      });
      setCurrentStep('confirmation');
    }
  };

  const renderInputView = () => (
    <div className="space-y-6">
      {/* Withdraw Amount Field */}
      <div className="max-w-2xl">
        <Label className="text-white mb-4 block">Enter the amount</Label>
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 flex items-center">
            <span className="text-white font-heading text-6xl md:text-7xl leading-none mr-2">
              $
            </span>
            <AmountInput
              decimalPlaces={6}
              value={withdrawAmount}
              onChange={(value: bigint) => setWithdrawAmount(value)}
              className="w-full bg-transparent border-0 text-white font-heading text-6xl md:text-7xl leading-none p-0 focus:ring-0 focus:outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
            />
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMaxClick}
              className="h-8 px-3 rounded-xl border border-borderCard text-white/90 hover:bg-white/5 transition-all"
            >
              Max
            </Button>
            <div className="text-white font-medium text-2xl">USDC</div>
          </div>
        </div>
        {hasInsufficientBalance && (
          <p className="text-sm text-button-destructive-text mt-2">
            Insufficient balance for selected amount
          </p>
        )}
      </div>

      {/* Available Balance */}
      <div className="flex items-center justify-between">
        <span className="text-white">Available to Withdraw:</span>
        <div className="flex items-center gap-2">
          <span className="text-white">
            ${stringifyValue(availableBalance, 'nat', 6, 2)}
          </span>
          <UsdcTooltip />
        </div>
      </div>

      {/* Proceed Button */}
      <Button
        onClick={handleProceed}
        disabled={
          !withdrawAmount || withdrawAmount === 0n || hasInsufficientBalance
        }
        className="w-full"
      >
        Proceed
      </Button>
    </div>
  );

  const renderConfirmationView = () => {
    // Convert portfolio data to SelectedStrategy format for PortfolioChangesSummary
    const strategies =
      positions?.map(position => ({
        strategy: {
          key: position.key,
          protocolId: position.strategy.protocolId,
          protocolName: position.strategy.protocolName,
          name: position.strategy.assetSymbol,
          chain: position.strategy.networkId,
          apy: position.strategy.baseApy,
        },
        allocation: position.targetAllocation,
      })) || [];

    const currentAllocations =
      positions?.reduce(
        (acc, position) => {
          acc[position.key] = position.actualAllocation;
          return acc;
        },
        {} as Record<string, number>,
      ) || {};

    return (
      <div className="space-y-6">
        <div className="bg-card-bg p-4 rounded-lg max-w-2xl">
          <div className="text-sublabel text-sm">Withdraw Amount</div>
          <div className="flex flex-row items-end justify-start gap-3 mt-4">
            <span className="text-white font-heading text-4xl md:text-5xl">
              ${stringifyValue(withdrawAmount, 'nat', 6, 2)}
            </span>
            <div className="flex flex-row gap-1">
              <span className="text-white text-2xl font-heading">USDC</span>
              <UsdcTooltip />
            </div>
          </div>
        </div>

        <PortfolioChangesSummary
          strategies={strategies}
          currentAllocations={currentAllocations}
          initialFunding={portfolioBalance || 0n}
          withdrawAmount={withdrawAmount}
          showChanges={true}
        />

        {/* Gas Fees */}
        <GasFeesDisplay />

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4">
          <Button variant="secondary" onClick={() => setCurrentStep('input')}>
            Back
          </Button>
          <Button onClick={handleConfirmWithdraw} className="flex-1">
            Confirm Withdraw
          </Button>
        </div>

        {/* Terms of Service */}
        <div className="bg-card-bg p-4 rounded-lg mt-4 max-w-2xl">
          <div className="text-sublabel text-sm">
            By confirming this transaction, you authorize YMax to execute the
            transactions needed to complete your request and agree to the{' '}
            <a
              href="#"
              className="text-textActivated underline hover:opacity-80"
            >
              Terms of Service
            </a>
            . All blockchain transactions carry risk, including the potential
            loss of funds.
          </div>
        </div>
      </div>
    );
  };

  const renderProgressView = () => (
    <ProgressView
      title="Withdrawal in Progress"
      description={[
        'Your withdrawal request is being sent to your YMax portfolio. This may take a few moments.',
      ]}
      className="max-w-2xl"
    />
  );

  const renderSuccessView = () => (
    <SuccessContent
      title="Withdrawal Confirmed"
      description={[
        "Your withdrawal has been successfully submitted to your Ymax portfolio. We're orchestrating the bridges, transfers, and other operations needed to complete your withdrawal. As part of your withdrawal, we will be rebalancing your portfolio back to your target allocations and you may see some of your positions both increasing and decreasing to accomplish this efficiently. This may take up to 30 minutes. You can track progress anytime from your dashboard.",
      ]}
      onReturnToDashboard={handleClose}
      className="max-w-2xl"
    />
  );

  const renderDialogContent = () => {
    switch (currentStep) {
      case 'input':
        return renderInputView();
      case 'confirmation':
        return renderConfirmationView();
      case 'progress':
        return renderProgressView();
      case 'success':
        return renderSuccessView();
      default:
        return renderInputView();
    }
  };

  const renderDialogHeader = () => {
    switch (currentStep) {
      case 'input':
        return (
          <DialogHeader>
            <DialogTitle>Withdraw Funds</DialogTitle>
            <DialogDescription className="max-w-2xl">
              Your withdrawal will rebalance your remaining positions back to
              their target allocations. If any of your positions would have less
              than $10 remaining after the rebalance, that position will be
              removed from your portfolio and reallocated across your remaining
              positions.
            </DialogDescription>
          </DialogHeader>
        );
      case 'confirmation':
        return (
          <DialogHeader>
            <DialogTitle>Review Withdrawal</DialogTitle>
            <DialogDescription className="max-w-2xl">
              We will withdraw your selected amount and rebalance your positions
              back to their target allocations.
            </DialogDescription>
          </DialogHeader>
        );
      case 'progress':
      case 'success':
        return null; // ProgressView and SuccessView handle their own headers
      default:
        return (
          <DialogHeader>
            <DialogTitle>Withdraw Funds</DialogTitle>
            <DialogDescription className="max-w-2xl">
              Your withdrawal will rebalance your remaining positions back to
              their target allocations. If any of your positions would have less
              than $10 remaining after the rebalance, that position will be
              removed from your portfolio and reallocated across your remaining
              positions.
            </DialogDescription>
          </DialogHeader>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <Icon name="arrow-up-line" size={16} />
          Withdraw
        </Button>
      </DialogTrigger>
      <DialogContent className="pb-2 w-fit max-w-[95vw] overflow-y-visible max-h-[90vh] grid grid-rows-[auto_1fr]">
        <div className="overflow-y-auto min-h-0 space-y-6">
          {renderDialogHeader()}
          {renderDialogContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
