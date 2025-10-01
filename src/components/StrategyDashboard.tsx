import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRight, Wallet } from 'lucide-react';
import { useAgoric } from '@agoric/react-components';
import WalletConnection from '@/components/WalletConnection';
import { usePortfolioStore } from '@/store';
import RebalanceModal from '@/components/RebalanceModal';
import ApplyOptimizationModal from '@/components/ApplyOptimizationModal';
import { useApy } from '@/hooks/useStrategyMetrics';
import { formatApy, formatUsdCompact } from '@/lib/utils';
import { useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { OptimizationSuggestion } from '@/hooks/useOptimizationSuggestions';
import { depositSourceChains } from '@/constants/chains';
import { useUSDCBalance } from '@/hooks/useUSDCBalance';
import { usePortfolioBalance } from '@/hooks/usePortfolioBalance';
import {
  usePortfolioPositions,
  type UnifiedPosition,
} from '@/hooks/usePortfolioPositions';
import { ErrorState, LoadingState } from '@/components/shared/DataState';
import { stringifyValue } from '@agoric/web-components';
import { usePurse } from '@/hooks/usePurse';
import Icon from './ui/icon';
import { useOptimizationSuggestions } from '@/hooks/useOptimizationSuggestions';
import YieldChart from './YieldChart';
import { useNavigate } from 'react-router-dom';
import ProtocolDisplay from '@/components/shared/ProtocolDisplay';
import NetworkDisplay from '@/components/shared/NetworkDisplay';

const StrategyDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { walletConnection } = useAgoric();
  const { data: { portfolioOfferId } = {} } = usePortfolioStore();
  const {
    positions: unifiedPositions,
    isLoading: isPositionsLoading,
    isError: positionsError,
    error: positionsErrorData,
  } = usePortfolioPositions();

  const { optimizationSuggestions } = useOptimizationSuggestions();
  const usdcBalance = useUSDCBalance();
  const portfolioBalance = usePortfolioBalance();

  // TODO: calculate gains
  const gainsValue = 0;

  // Calculate weighted average portfolio APY
  const portfolioApy = useMemo(() => {
    if (!unifiedPositions || unifiedPositions.length === 0) {
      return 0;
    }

    let totalWeightedApy = 0;

    unifiedPositions.forEach(position => {
      if (position.actualAllocation > 0) {
        // Get APY from the strategy's baseApy or use a default
        const apy = position.strategy.baseApy || 0;
        const weight = position.actualAllocation;

        totalWeightedApy += apy * weight;
      }
    });

    return totalWeightedApy / 100; // Divide by 100 since allocations are percentages
  }, [unifiedPositions]);

  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');

  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const [showRebalanceDialog, setShowRebalanceDialog] = useState(false);
  const [selectedOptimization, setSelectedOptimization] =
    useState<OptimizationSuggestion | null>(null);
  const [isOptimizationModalOpen, setIsOptimizationModalOpen] = useState(false);
  const usdcPurse = usePurse('usdc');

  const handleQuickWithdraw = () => {
    console.log(`Withdrawing $${withdrawAmount} USDC`);
    setShowWithdrawDialog(false);
    setWithdrawAmount('');
  };

  const handleRebalance = (targetAllocation, onSuccess, onError) => {
    const offerId = Date.now();
    if (!portfolioOfferId) {
      toast({
        title: 'Portfolio Not Found',
        description: 'Unable to find your portfolio.',
        variant: 'destructive',
      });
      onError();
      return;
    }
    if (!walletConnection) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet to continue',
        variant: 'destructive',
      });
      onError();
      return;
    }

    walletConnection.makeOffer(
      {
        source: 'continuing',
        invitationMakerName: 'Rebalance',
        previousOffer: portfolioOfferId,
      },
      {},
      {
        targetAllocation,
      },
      update => {
        if (update.status === 'accepted') {
          onSuccess();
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
            onSuccess();
            return;
          }

          onError();
          toast({
            title: `Rebalance ${update.status}`,
            description: errorMessage,
            variant: 'destructive',
          });
        }
      },
      offerId,
    );
  };

  const handleQuickDeposit = () => {
    // This would handle the deposit logic
    console.log(`Depositing $${depositAmount} USDC`);
    const parsedAmount = Number(depositAmount) * 1_000_000;
    const depositAmountBigInt = BigInt(parsedAmount);
    if (!walletConnection) {
      toast({
        title: 'Wallet not connected',
        description: 'Please connect your wallet first.',
        variant: 'destructive',
      });
      return;
    }
    if (depositAmountBigInt === 0n) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a non-zero amount.',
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
      value: depositAmountBigInt,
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

  const [selectedChain, setSelectedChain] = useState('agoric');

  // Helper function to determine badge color based on target vs actual percentage
  const getPercentageBadgeColor = (actual: number, target: number) => {
    return actual === target
      ? 'bg-green-500/20 text-green-400 border-green-500/30'
      : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
  };

  // Table row component to display a position with live APY fetched via useStrategyMetrics
  const PositionRow: React.FC<{
    position: UnifiedPosition;
    onClick?: () => void;
  }> = ({ position, onClick }) => {
    const { data: apy, isLoading } = useApy(position.key);
    const apyDisplay = isLoading || apy === undefined ? '—' : formatApy(apy);

    const protocolId = position.strategy?.protocolId ?? position.key;
    const protocolName = position.strategy?.protocolName ?? protocolId;
    const networkId = position.strategy?.networkId ?? 'unknown';
    const networkName = position.strategy?.networkName ?? networkId;
    const displayInstrument = position.strategy?.instrumentId ?? position.key;

    return (
      <TableRow onClick={onClick}>
        <TableCell>
          <ProtocolDisplay
            protocolId={protocolId}
            protocolName={protocolName}
          />
        </TableCell>
        <TableCell>{displayInstrument}</TableCell>
        <TableCell>
          <NetworkDisplay chainId={networkId} chainName={networkName} />
        </TableCell>
        <TableCell className="font-semibold">{apyDisplay}</TableCell>
        <TableCell className="font-semibold">
          {position.targetAllocation.toFixed(0)}%
        </TableCell>
        <TableCell>
          <Badge
            variant="secondary"
            className={`${getPercentageBadgeColor(
              position.actualAllocation,
              position.targetAllocation,
            )} text-xs`}
          >
            {position.actualAllocation.toFixed(2)}%
          </Badge>
        </TableCell>
        <TableCell className="font-semibold">
          ${stringifyValue(position.balance, 'nat', 6, 2)}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-2">
      {/* Portfolio Balance Section */}
      <Card className="px-0">
        <div className="px-6 flex flex-row items-center justify-between mb-4">
          <div className="flex flex-row items-end gap-12">
            <div>
              <p className="uppercase text-xs text-sublabel font-bold mb-2">
                Portfolio Value
              </p>
              <h3 className="font-heading text-white text-5xl">
                {formatUsdCompact(Number(portfolioBalance) / 1_000_000)}
              </h3>
            </div>
            <div>
              <p className="uppercase text-xs text-sublabel font-bold mb-1">
                Total Yield
              </p>
              <div className="text-badge-apy-text text-lg">
                {new Intl.NumberFormat(undefined, {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                }).format(Math.abs(gainsValue))}
              </div>
            </div>
            <div>
              <p className="uppercase text-xs text-sublabel font-bold mb-1">
                Portfolio APY
              </p>
              <div className="text-white text-lg">
                {formatApy(portfolioApy)}
              </div>
            </div>
          </div>
          {walletConnection && (
            <div className="flex justify-start items-center gap-2">
              <Dialog
                open={showDepositDialog}
                onOpenChange={setShowDepositDialog}
              >
                <DialogTrigger asChild>
                  <Button>
                    Deposit
                    <Icon name="arrow-down-line" size={16} />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Quick Deposit</DialogTitle>
                    <DialogDescription>
                      Deposit USDC that will be allocated proportionally to your
                      current distribution
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    {/* Deposit Source */}
                    <div>
                      <Label className="text-white mb-1 block">
                        Source Chain
                      </Label>
                      <Select
                        value={selectedChain}
                        onValueChange={setSelectedChain}
                      >
                        <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-600 text-white">
                          {depositSourceChains.map(chain => (
                            <SelectItem
                              key={chain.id}
                              value={chain.id}
                              disabled={!chain.available}
                              className={
                                chain.available
                                  ? ''
                                  : 'opacity-50 cursor-not-allowed'
                              }
                            >
                              {chain.name}
                              {!chain.available && (
                                <span className="text-xs ml-2 text-slate-400">
                                  Coming soon
                                </span>
                              )}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedChain === 'agoric' && usdcPurse && (
                        <p className="text-xs text-slate-400 mt-1">
                          Available:{' '}
                          {stringifyValue(
                            usdcPurse.currentAmount.value,
                            'nat',
                            6,
                            2,
                          )}{' '}
                          USDC
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="deposit-amount" className="text-white">
                        Amount (USDC)
                      </Label>
                      <Input
                        id="deposit-amount"
                        type="number"
                        value={depositAmount}
                        onChange={e => setDepositAmount(e.target.value)}
                        className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-500"
                        placeholder="0"
                      />
                    </div>

                    {/* Current allocation list */}
                    <div className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-lg">
                      <p className="mb-2">Current allocation:</p>
                      <ul className="space-y-1">
                        {Object.values(unifiedPositions).map(position => (
                          <li key={position.key}>
                            • {position.strategy?.protocolName ?? position.key}:
                            ${stringifyValue(position.balance, 'nat', 6, 2)} |
                            Target {position.targetAllocation.toFixed(0)}%
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      onClick={handleQuickDeposit}
                      disabled={!depositAmount || Number(depositAmount) <= 0}
                      className="w-full"
                    >
                      Confirm Deposit
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Withdraw Button */}
              <Dialog
                open={showWithdrawDialog}
                onOpenChange={setShowWithdrawDialog}
              >
                <DialogTrigger asChild>
                  <Button variant="secondary">
                    Withdraw
                    <Icon name="arrow-up-line" size={16} />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Quick Withdraw</DialogTitle>
                    <DialogDescription>
                      Withdraw USDC proportionally from your current
                      distribution
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="withdraw-amount" className="text-white">
                        Amount (USDC)
                      </Label>
                      <Input
                        id="withdraw-amount"
                        type="number"
                        value={withdrawAmount}
                        onChange={e => setWithdrawAmount(e.target.value)}
                        className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-500"
                        placeholder="0"
                      />
                    </div>

                    {/* Current allocation list */}
                    <div className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-lg">
                      <p className="mb-2">Current allocation:</p>
                      <ul className="space-y-1">
                        {unifiedPositions.map(position => (
                          <li key={position.key}>
                            • {position.strategy?.protocolName ?? position.key}:{' '}
                            {position.targetAllocation.toFixed(0)}%
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="text-xs text-slate-400">
                      Total available to withdraw:{' '}
                      {stringifyValue(usdcBalance, 'nat', 6, 2)} USDC
                    </p>
                    <Button
                      onClick={handleQuickWithdraw}
                      disabled={!withdrawAmount || Number(withdrawAmount) <= 0}
                      className="w-full"
                    >
                      Confirm Withdraw
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Rebalance Button */}
              <Button
                variant="secondary"
                onClick={() => setShowRebalanceDialog(true)}
              >
                Rebalance
                <Icon name="refresh-line" size={16} />
              </Button>
            </div>
          )}
        </div>
        {/* Portfolio Chart */}
        <div className="pb-4 relative">
          <YieldChart height="h-40" />
          {/* Fake bottom line extension */}
          <div
            className="absolute bottom-0 left-0"
            style={{
              bottom: '20.5px',
              left: '0px',
              width: '50px',
              height: '1.2px',
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              zIndex: 10,
            }}
          />
        </div>
      </Card>

      {/* Yield Opportunities */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-white flex items-center space-x-2">
            <Badge variant="brand" className="mr-4">
              <Icon name="stars" size={20} className="mr-2" />
              Max
            </Badge>
            Optimization Suggestions
          </h2>
        </div>
        {optimizationSuggestions.length > 0 ? (
          optimizationSuggestions.map((suggestion, index) => (
            <div
              key={suggestion.id}
              className={`mb-2 ${
                index === 0 ? 'border-suggestion-gradient' : ''
              }`}
            >
              <div className="flex flex-row items-center justify-between bg-page-bg rounded-xl p-4">
                <div>
                  <div className="flex flex-row items-center space-x-2">
                    <h3 className="text-md font-medium text-white">
                      {suggestion.title}
                    </h3>
                    {index === 0 && (
                      <Badge variant="primary" className="text-xs">
                        <Icon name="stars" size={16} className="mr-2" />
                        Top
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm/6 text-table-text ">
                    {suggestion.subtitle}
                  </p>
                </div>
                <div className="flex flex-row items-center space-x-6">
                  <p className="text-sm text-table-text">
                    <span className="text-white text-lg font-medium">
                      +
                      {new Intl.NumberFormat(undefined, {
                        style: 'currency',
                        currency: 'USD',
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      }).format(suggestion.gain)}
                    </span>{' '}
                    / year
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSelectedOptimization(suggestion);
                      setIsOptimizationModalOpen(true);
                    }}
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="border-suggestion-gradient rounded-xl">
            <div className="p-4 flex flex-col items-center justify-center bg-card-bg">
              <h3 className="text-xl font-semibold text-white mb-2">
                Your portfolio is live and earning yield.
              </h3>
              <p className="text-sublabel">
                Max is reviewing it for optimizations - check back soon to see
                ways you could earn more.
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Distribution (Your Positions) */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-medium text-white">Portfolio</h2>
          <Button onClick={() => navigate('/edit-portfolio')}>
            Edit Portfolio
          </Button>
        </div>

        {!walletConnection ? (
          <div className="flex flex-col items-center justify-center">
            <Wallet className="w-12 h-12 text-white mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              Connect Your Wallet
            </h3>
            <p className="text-sublabel mb-6">
              Connect your wallet to view and manage your positions
            </p>
            <WalletConnection />
          </div>
        ) : isPositionsLoading ? (
          <LoadingState
            title="Loading your portfolio..."
            message="Please wait while we load your current positions"
          />
        ) : positionsError ? (
          <ErrorState
            title="Unable to load positions"
            message={
              positionsErrorData instanceof Error
                ? positionsErrorData.message
                : 'Please try again later.'
            }
            action={
              <Button
                variant="secondary"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Protocol</TableHead>
                <TableHead>Pool</TableHead>
                <TableHead>Chain</TableHead>
                <TableHead>APY</TableHead>
                <TableHead>Target %</TableHead>
                <TableHead>Actual %</TableHead>
                <TableHead>Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unifiedPositions.map(position => (
                <PositionRow key={position.key} position={position} />
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <RebalanceModal
        open={showRebalanceDialog}
        onOpenChange={setShowRebalanceDialog}
        onRebalance={handleRebalance}
      />

      <ApplyOptimizationModal
        open={isOptimizationModalOpen}
        onOpenChange={setIsOptimizationModalOpen}
        suggestion={selectedOptimization}
      />
    </div>
  );
};

export default StrategyDashboard;
