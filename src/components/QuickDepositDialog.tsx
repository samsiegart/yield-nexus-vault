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
import { GetUsdcButton } from '@/components/GetUsdcButton';
import UsdcTooltip from '@/components/shared/UsdcTooltip';
import { useGetUsdcDialog } from '@/stores/useGetUsdcDialog';
import ProgressView from '@/components/shared/ProgressView';
import PortfolioChangesSummary from '@/components/shared/PortfolioChangesSummary';
import SuccessContent from '@/components/shared/SuccessContent';
import GasFeesDisplay from '@/components/shared/GasFeesDisplay';
import { usePortfolioPositions } from '@/hooks/usePortfolioPositions';
import { usePortfolioBalance } from '@/hooks/usePortfolioBalance';
import Divider from './ui/divider';

type DepositStep = 'input' | 'confirmation' | 'progress' | 'success';

export default function QuickDepositDialog() {
  const [open, setOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState<bigint | undefined>(
    undefined,
  );
  const [currentStep, setCurrentStep] = useState<DepositStep>('input');

  const { openDialog: openGetUsdcDialog } = useGetUsdcDialog();

  const { walletConnection } = useAgoric();
  const { data: { portfolioOfferId } = {} } = usePortfolioStore();
  const { toast } = useToast();
  const usdcPurse = usePurse('usdc');
  const { positions } = usePortfolioPositions();
  const portfolioBalance = usePortfolioBalance();
  // Calculate available balance
  const availableBalance = usdcPurse?.currentAmount.value ?? 0n;

  // Validation
  const hasInsufficientBalance =
    depositAmount !== undefined && depositAmount > availableBalance;

  const handleMaxClick = () => {
    setDepositAmount(availableBalance);
  };

  const handleClose = () => {
    setOpen(false);
    setCurrentStep('input');
    setDepositAmount(undefined);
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
    if (!depositAmount) return;

    if (!walletConnection) {
      toast({
        title: 'Wallet not connected',
        description: 'Please connect your wallet first.',
        variant: 'destructive',
      });
      return;
    }

    if (depositAmount === 0n) {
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
          'A portfolio must be created before making a quick deposit.',
        variant: 'destructive',
      });
      return;
    }

    // Move to confirmation step
    setCurrentStep('confirmation');
  };

  const handleConfirmDeposit = async () => {
    if (!depositAmount) return;

    console.log(
      `Depositing $${stringifyValue(depositAmount, 'nat', 6, 2)} USDC`,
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
      value: depositAmount,
    };

    try {
      const offerPromise = new Promise<void>((resolve, reject) => {
        const offerSpec = {
          source: 'continuing',
          invitationMakerName: 'Rebalance',
          previousOffer: portfolioOfferId,
        };

        const proposal = {
          give: {
            Deposit: usdcAmount,
          },
        };

        const args = {
          flow: [
            {
              src: '<Deposit>',
              dest: '+agoric',
              amount: usdcAmount,
            },
          ],
        };

        walletConnection.makeOffer(
          offerSpec,
          proposal,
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

              reject(new Error(errorMessage));
            } else if (update.status === 'accepted') {
              resolve();
            }
          },
          offerId,
        );
      });

      await offerPromise;

      toast({
        title: 'Deposit Confirmed',
        description: 'Your deposit has been successfully submitted.',
        variant: 'success',
      });

      setCurrentStep('success');
    } catch (error) {
      console.error('Deposit failed:', error);
      toast({
        title: 'Deposit Failed',
        description:
          error instanceof Error ? error.message : 'Transaction failed',
        variant: 'destructive',
      });
      setCurrentStep('confirmation');
    }
  };

  const renderInputView = () => (
    <div className="space-y-6">
      {/* Deposit Amount Field */}
      <div className="max-w-2xl">
        <Label className="text-white mb-4 block">Enter the amount</Label>
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 flex items-center">
            <span className="text-white font-heading text-6xl md:text-7xl leading-none mr-2">
              $
            </span>
            <AmountInput
              decimalPlaces={6}
              value={depositAmount}
              onChange={(value: bigint) => setDepositAmount(value)}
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
        <span className="text-white">Available Balance:</span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-white">
              ${stringifyValue(availableBalance, 'nat', 6, 2)}
            </span>
            <UsdcTooltip />
          </div>
          <GetUsdcButton
            onClick={() => {
              setOpen(false);
              setTimeout(() => openGetUsdcDialog(), 250);
            }}
          />
        </div>
      </div>

      {/* Proceed Button */}
      <Button
        onClick={handleProceed}
        disabled={
          !depositAmount || depositAmount === 0n || hasInsufficientBalance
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

    const initialFunding = portfolioBalance || 0n;

    return (
      <div className="space-y-6">
        <div className="bg-card-bg p-4 rounded-lg max-w-2xl">
          <div className="text-sublabel text-sm">Deposit Amount</div>
          <div className="flex flex-row items-end justify-start gap-3 mt-4">
            <span className="text-white font-heading text-4xl md:text-5xl">
              ${stringifyValue(depositAmount, 'nat', 6, 2)}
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
          initialFunding={initialFunding}
          depositAmount={depositAmount}
          showChanges={true}
        />

        {/* Gas Fees */}
        <GasFeesDisplay />

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4">
          <Button variant="secondary" onClick={() => setCurrentStep('input')}>
            Back
          </Button>
          <Button onClick={handleConfirmDeposit} className="flex-1">
            Confirm Deposit
          </Button>
        </div>

        {/* Terms of Service */}
        {/* TODO: Add Terms of Service link */}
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
      title="Deposit in Progress"
      description={[
        'Your deposit request is being sent to your YMax portfolio. This may take a few moments.',
      ]}
    />
  );

  const renderSuccessView = () => (
    <SuccessContent
      title="Deposit Confirmed"
      description={[
        "Your deposit has been successfully submitted to your Ymax portfolio. We're orchestrating the bridges, transfers, and other operations needed to complete your deposit. As part of your deposit, we will be rebalancing your portfolio back to your target allocations and you may see some of your positions both increasing and decreasing to accomplish efficiently. This may take up to 30 minutes. You can track progress anytime from your dashboard.",
      ]}
      onReturnToDashboard={handleClose}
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
            <DialogTitle>Deposit Funds</DialogTitle>
            <DialogDescription className="max-w-2xl">
              When you deposit additional funds we will deploy them into your
              portfolio and rebalance your positions back to their target
              allocations.
            </DialogDescription>
          </DialogHeader>
        );
      case 'confirmation':
        return (
          <DialogHeader>
            <DialogTitle>Review Deposit</DialogTitle>
            <DialogDescription className="max-w-2xl">
              When you deposit additional funds we will deploy them into your
              portfolio and rebalance your positions back to their target
              allocations.
            </DialogDescription>
          </DialogHeader>
        );
      case 'progress':
      case 'success':
        return null; // ProgressView and SuccessView handle their own headers
      default:
        return (
          <DialogHeader>
            <DialogTitle>Deposit Funds</DialogTitle>
            <DialogDescription className="max-w-2xl">
              When you deposit additional funds we will deploy them into your
              portfolio and rebalance your positions back to their target
              allocations.
            </DialogDescription>
          </DialogHeader>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Icon name="arrow-down-line" size={16} />
          Deposit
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
