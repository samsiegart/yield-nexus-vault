import React, { useState } from 'react';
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
import { Info } from 'lucide-react';
import Icon from '@/components/ui/icon';
import { useAgoric, AmountInput } from '@agoric/react-components';
import { usePortfolioStore } from '@/store';
import { useToast } from '@/hooks/use-toast';
import { usePurse } from '@/hooks/usePurse';
import { stringifyValue } from '@agoric/web-components';
import { GetUsdcButton } from '@/components/GetUsdcButton';
import UsdcTooltip from '@/components/shared/UsdcTooltip';
import { useGetUsdcDialog } from '@/stores/useGetUsdcDialog';

export default function QuickDepositDialog() {
  const [open, setOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState<bigint | undefined>(
    undefined,
  );

  const { openDialog: openGetUsdcDialog } = useGetUsdcDialog();

  const { walletConnection } = useAgoric();
  const { data: { portfolioOfferId } = {} } = usePortfolioStore();
  const { toast } = useToast();
  const usdcPurse = usePurse('usdc');

  // Calculate available balance
  const availableBalance = usdcPurse?.currentAmount.value ?? 0n;

  // Validation
  const hasInsufficientBalance =
    depositAmount !== undefined && depositAmount > availableBalance;

  const handleMaxClick = () => {
    setDepositAmount(availableBalance);
  };

  const handleQuickDeposit = () => {
    if (!depositAmount) return;

    console.log(
      `Depositing $${stringifyValue(depositAmount, 'nat', 6, 2)} USDC`,
    );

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

    const USDCBrand = usdcPurse?.brand;
    if (!USDCBrand) {
      toast({
        title: 'Missing brand',
        description: 'Required brand (USDC) is not available in purses.',
        variant: 'destructive',
      });
      return;
    }

    const offerId = Date.now();
    const usdcAmount = {
      brand: USDCBrand as Brand<'nat'>,
      value: depositAmount,
    };

    walletConnection.makeOffer(
      {
        source: 'continuing',
        invitationMakerName: 'Rebalance',
        previousOffer: portfolioOfferId,
      },
      {
        give: {
          Deposit: usdcAmount,
        },
      },
      {
        flow: [
          {
            src: '<Deposit>',
            dest: '+agoric',
            amount: usdcAmount,
          },
        ],
      },
      update => {
        console.log('Deposit offer update', update);

        const errorMessage =
          update.data &&
          typeof update.data === 'object' &&
          'message' in update.data
            ? (update.data as { message: string }).message
            : undefined;
        const errorStr = String(errorMessage || '').toLowerCase();

        // UNTIL: @https://github.com/agoric-labs/ymax-poc-ui/issues/58
        // Treat "invalid string" error as success
        const effectiveStatus =
          (update.status === 'error' || update.status === 'rejected') &&
          errorStr.includes('invalid string')
            ? 'accepted'
            : update.status;

        toast({
          title: `Offer ${effectiveStatus}`,
          // Show description only if message exists (e.g., Error objects)
          description:
            effectiveStatus === 'accepted' ? undefined : errorMessage,
          variant:
            effectiveStatus === 'error' || effectiveStatus === 'rejected'
              ? 'destructive'
              : effectiveStatus === 'accepted'
                ? 'success'
                : 'default',
        });
      },
      offerId,
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Icon name="arrow-down-line" size={16} />
          Deposit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deploy More Funds</DialogTitle>
          <DialogDescription>
            Ymax will deposit the additional funds into your portfolio and then
            rebalance your portfolio to your target positions.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {/* Deposit Amount Field */}
          <div>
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

          {/* Gas Fees */}
          <div className="flex items-center justify-between">
            <span className="text-white">Gas Fees:</span>
            <span className="text-textSuccess">$0 (Covered by Ymax)</span>
          </div>

          {/* Deploy Button */}
          <Button
            onClick={handleQuickDeposit}
            disabled={
              !depositAmount || depositAmount === 0n || hasInsufficientBalance
            }
            className="w-full bg-textSuccess hover:bg-textSuccess/80 text-white"
          >
            Deploy Funds
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
