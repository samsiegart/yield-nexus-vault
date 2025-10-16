import React, { useRef, useState, useLayoutEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AgoricChainStoragePathKind as Kind } from '@agoric/rpc';
import { Lock, Unlock, Scale } from 'lucide-react';
import { useAgoric, AmountInput } from '@agoric/react-components';
import { stringifyValue } from '@agoric/web-components';
import type { BaseStrategy, SelectedStrategy } from '@/types/portfolio';
import { usePurse } from '@/hooks/usePurse';
import { Slider } from '@/components/ui/slider';
import Divider from '@/components/ui/divider';
import {
  createAllocationModel,
  type AllocationModel,
} from '@/lib/allocationModel';
import Icon from '@/components/ui/icon';
import { useWalletDialog } from '@/hooks/useWalletDialog';
import { GetUsdcButton } from '@/components/GetUsdcButton';
import { useToast } from '@/hooks/use-toast';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import ApyDisplay from '@/components/shared/ApyDisplay';
import { getChainName } from '@/constants/caipChains';
import AvailableOpportunitiesTable from '@/components/shared/AvailableOpportunitiesTable';
import NetworkDisplay from './shared/NetworkDisplay';
import ProtocolIcon from './shared/ProtocolIcon';
import TruncatedText from './shared/TruncatedText';
import Welcome from './Welcome';
import { useWalletStore } from '@/store/wallet';
import CreatePortfolioModal from './CreatePortfolioModal';
import { useUIStore } from '@/store/ui';

import { capitalize } from '@/lib/utils';

// Custom hook for portfolio validation
const usePortfolioValidation = (
  selectedStrategies: SelectedStrategy[],
  totalAllocation: number,
  initialFunding: bigint | undefined,
  availableBalance: bigint | undefined,
) => {
  const validationErrors: string[] = [];
  const infoMessages: string[] = [];

  if (selectedStrategies.length === 0) {
    infoMessages.push('Add opportunities to your portfolio to proceed');
  }

  if (totalAllocation !== 100 && selectedStrategies.length > 0) {
    validationErrors.push(
      'Your total allocation needs to equal 100% to proceed',
    );
  }

  if (
    initialFunding !== undefined &&
    availableBalance !== undefined &&
    initialFunding > availableBalance
  ) {
    validationErrors.push('Insufficient balance for selected amount');
  }

  const canCreatePortfolio =
    validationErrors.length === 0 && selectedStrategies.length > 0;

  return { validationErrors, infoMessages, canCreatePortfolio };
};

const CreatePortfolioView: React.FC = () => {
  const { walletConnection, chainStorageWatcher: watcher } = useAgoric();
  const { openDialog } = useWalletDialog();
  const { hasRedirectedToDashboard } = useWalletStore();
  const { toast } = useToast();
  const { refetch: refetchPortfolioData } = usePortfolioData();
  const { ymaxVersion } = useUIStore();
  const [hasClickedGetStarted, setHasClickedGetStarted] = useState(false);
  const [initialFunding, setInitialFunding] = useState<bigint | undefined>(
    undefined,
  );
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const modelRef = useRef<AllocationModel>(createAllocationModel());
  const opportunitiesCardRef = useRef<HTMLDivElement>(null);
  const previousTablePositionRef = useRef<number | null>(null);

  const [selectedStrategies, setSelectedStrategies] = useState<
    SelectedStrategy[]
  >([]);

  // Helper to capture table position before layout changes
  const captureTablePosition = () => {
    if (opportunitiesCardRef.current) {
      previousTablePositionRef.current =
        opportunitiesCardRef.current.getBoundingClientRect().top;
    }
  };

  // Calculate total allocation
  const totalAllocation = selectedStrategies.reduce(
    (sum, strategy) => sum + strategy.allocation,
    0,
  );

  const usdcPurse = usePurse('usdc');
  const availableBalance = usdcPurse?.currentAmount.value as bigint | undefined;

  const { validationErrors, infoMessages, canCreatePortfolio } =
    usePortfolioValidation(
      selectedStrategies,
      totalAllocation,
      initialFunding,
      availableBalance,
    );

  // Restore scroll position after changes that affect layout
  useLayoutEffect(() => {
    if (
      previousTablePositionRef.current !== null &&
      opportunitiesCardRef.current
    ) {
      const currentPosition =
        opportunitiesCardRef.current.getBoundingClientRect().top;
      const offset = currentPosition - previousTablePositionRef.current;

      if (offset !== 0) {
        window.scrollBy({ top: offset, behavior: 'instant' });
      }

      previousTablePositionRef.current = null;
    }
  }, [selectedStrategies, validationErrors, infoMessages]);

  const handleGetStarted = () => {
    setHasClickedGetStarted(true);
  };

  // Show welcome screen if user hasn't seen it yet
  if (!hasRedirectedToDashboard && !hasClickedGetStarted) {
    return <Welcome onGetStarted={handleGetStarted} />;
  }

  const syncAllocationsFromModel = (list: SelectedStrategy[]) => {
    const weights = modelRef.current.getWeights();
    return list.map((item, index) => ({
      ...item,
      allocation: weights[index] ?? item.allocation,
    }));
  };

  const handleAddStrategy = (strategy: BaseStrategy) => {
    captureTablePosition();

    setSelectedStrategies(prev => {
      if (prev.some(s => s.strategy.key === strategy.key)) return prev;

      // If this is the first strategy, reset the model to ensure it starts fresh
      if (prev.length === 0) {
        modelRef.current = createAllocationModel();
      }

      modelRef.current.addRow();
      const next = [...prev, { strategy, allocation: 0 }];
      return syncAllocationsFromModel(next);
    });
    handleRebalance();
  };

  const handleRemoveStrategy = (strategy: BaseStrategy) => {
    captureTablePosition();

    setSelectedStrategies(prev => {
      const index = prev.findIndex(s => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      modelRef.current.deleteRow(index);
      const next = prev.filter((_, i) => i !== index);
      return syncAllocationsFromModel(next);
    });
  };

  const handleAllocationChange = (
    strategy: BaseStrategy,
    allocation: number,
  ) => {
    captureTablePosition();

    setSelectedStrategies(prev => {
      const index = prev.findIndex(s => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      try {
        modelRef.current.setWeightAndRedistribute(index, allocation);
      } catch (e) {
        // ignore invalid operations (e.g., on locked rows) and keep prev
        return prev;
      }
      return syncAllocationsFromModel(prev);
    });
  };

  const handleLockToggle = (strategy: BaseStrategy, locked: boolean) => {
    captureTablePosition();

    setSelectedStrategies(prev => {
      const index = prev.findIndex(s => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      try {
        modelRef.current.lock(index, locked);
      } catch (e) {
        return prev;
      }
      // allocations may shift when unlocking; resync either way
      return syncAllocationsFromModel(prev.map(s => ({ ...s })));
    });
  };

  const handleRebalance = () => {
    captureTablePosition();

    setSelectedStrategies(prev => {
      modelRef.current.balanceUnlockedRows();
      return syncAllocationsFromModel(prev);
    });
  };

  const handleInitialFundingChange = (value: bigint) => {
    captureTablePosition();
    setInitialFunding(value);
  };

  const clickCreatePortfolio = () => {
    if (!walletConnection) {
      openDialog();
    } else {
      setShowConfirmModal(true);
    }
  };

  return (
    <div className="space-y-2 container mx-auto px-4 py-8">
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-2">
        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Create Your Portfolio</CardTitle>
              </div>
              {selectedStrategies.length > 1 && (
                <Button size="sm" variant="secondary" onClick={handleRebalance}>
                  <Scale className="w-4 h-4 mr-2" />
                  Balance Evenly
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1">
            {selectedStrategies.length === 0 ? (
              <div className="text-center py-14">
                <Icon name="coin-line" size={40} color="white" />
                <h3 className="text-lg font-medium text-white mb-1">
                  No opportunities selected
                </h3>
                <p className="text-sublabel">
                  Add opportunities from below to create your portfolio
                </p>
              </div>
            ) : (
              <div className="md:grid md:grid-cols-[max-content_1fr_auto_auto] md:gap-y-5 md:gap-x-3">
                {selectedStrategies.map((selected, idx) => {
                  const locked = modelRef.current.getLocked(idx);
                  const lockDisabled = !modelRef.current.freedom && !locked;
                  return (
                    <div
                      key={selected.strategy.key}
                      className="py-2 contents md:items-center"
                    >
                      {/* Left: icon + names */}
                      <div className="flex items-center gap-3 min-w-0">
                        <ProtocolIcon
                          protocolId={selected.strategy.protocolId}
                          protocolName={capitalize(
                            selected.strategy.protocolName,
                          )}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-white font-semibold truncate">
                              {capitalize(selected.strategy.protocolName)}
                            </span>
                            <Badge
                              variant="apy"
                              className="uppercase tracking-wide text-xs font-bold"
                            >
                              <ApyDisplay strategyKey={selected.strategy.key} />
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sublabel text-sm mt-1">
                            <TruncatedText text={selected.strategy.name} />
                            <span className="text-divider">|</span>
                            <NetworkDisplay
                              chainId={selected.strategy.chain}
                              chainName={getChainName(selected.strategy.chain)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Slider column */}
                      <div className="w-full min-w-0 mt-4">
                        <Slider
                          value={[selected.allocation]}
                          onValueChange={val =>
                            handleAllocationChange(
                              selected.strategy,
                              val[0] ?? 0,
                            )
                          }
                          min={0}
                          max={100}
                          step={1}
                          disabled={locked}
                        />
                        <div className="mt-2 flex justify-between text-sublabel text-xs">
                          <span>0%</span>
                          <span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;25%</span>
                          <span>&nbsp;&nbsp;&nbsp;&nbsp;50%</span>
                          <span>&nbsp;&nbsp;&nbsp;75%</span>
                          <span>100%</span>
                        </div>
                      </div>
                      {/* Percentage input + lock */}
                      <div className="flex items-stretch h-10 border border-control-border rounded-xl overflow-hidden justify-self-end">
                        <Input
                          type="number"
                          value={selected.allocation}
                          onChange={e =>
                            handleAllocationChange(
                              selected.strategy,
                              Number.isFinite(Number(e.target.value))
                                ? Number(e.target.value)
                                : 0,
                            )
                          }
                          className="w-16 h-10 bg-transparent border-0 text-white text-center focus-visible:ring-0 focus:outline-none"
                          min={0}
                          max={100}
                          disabled={locked}
                        />
                        <div className="px-2 flex items-center text-control-border">
                          %
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleLockToggle(selected.strategy, !locked)
                          }
                          disabled={lockDisabled}
                          className={`px-3 flex items-center justify-center border-l border-control-border bg-lock-bg ${
                            locked ? 'text-badge-apy-text' : 'text-white'
                          } hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed`}
                          aria-label={locked ? 'Unlock' : 'Lock'}
                          title={locked ? 'Unlock' : 'Lock'}
                        >
                          {locked ? (
                            <Lock className="w-4 h-4" />
                          ) : (
                            <Unlock className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {/* Remove */}
                      <div className="justify-self-end">
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() =>
                            handleRemoveStrategy(selected.strategy)
                          }
                          aria-label="Remove"
                        >
                          <Icon name="delete-bin-7-line" size={16} />
                        </Button>
                      </div>
                      <Divider className="md:col-span-4" />
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
          {/* Total Allocation */}
          {selectedStrategies.length > 0 && (
            <CardFooter>
              <div className="flex justify-between items-center text-lg font-semibold w-full">
                <span className="text-white">Total Allocation:</span>
                <span
                  className={`${
                    totalAllocation === 100 ? 'text-white' : 'text-yellow-400'
                  }`}
                >
                  {totalAllocation}%
                </span>
              </div>
            </CardFooter>
          )}
        </Card>

        <Card className="sticky top-[5rem] self-start max-h-[calc(100vh-6rem)]">
          <h2 className="text-2xl font-heading text-white mb-5">
            Deposit Amount:
          </h2>
          <CardContent className="space-y-5">
            {/* Available balance row */}
            {walletConnection && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-white">Available Balance:</span>
                <span className="text-sublabel">
                  $
                  {availableBalance
                    ? stringifyValue(availableBalance, 'nat', 6)
                    : '0.00'}
                </span>
              </div>
            )}

            <GetUsdcButton />

            {/* Amount input with MAX */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 flex items-center">
                <span className="text-white font-heading text-6xl md:text-7xl leading-none mr-2">
                  $
                </span>
                <AmountInput
                  decimalPlaces={6}
                  value={initialFunding}
                  onChange={handleInitialFundingChange}
                  className="w-full bg-transparent border-0 text-white font-heading text-6xl md:text-7xl leading-none p-0 focus:ring-0 focus:outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
                />
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-3 rounded-xl border border-borderCard text-white/90 hover:bg-white/5"
                onClick={() =>
                  handleInitialFundingChange(availableBalance ?? 0n)
                }
              >
                MAX
              </Button>
            </div>

            {/* Gas info row */}
            <div className="flex items-center justify-between text-sm text-white">
              <span>Gas</span>
              <span>Paid by Ymax</span>
            </div>

            {/* Call to action */}
            <div>
              <Button
                className="w-full h-12 text-base rounded-button"
                disabled={walletConnection && !canCreatePortfolio}
                onClick={() => clickCreatePortfolio()}
              >
                {walletConnection ? 'Create Portfolio' : 'Connect Wallet'}
              </Button>
            </div>

            {/* Validation errors and info messages */}
            {walletConnection &&
              (validationErrors.length > 0 || infoMessages.length > 0) && (
                <div className="flex flex-col items-center justify-center space-y-1">
                  {validationErrors.map((error, index) => (
                    <p
                      key={`error-${index}`}
                      className="text-red-400 text-sm text-center"
                    >
                      {error}
                    </p>
                  ))}
                  {infoMessages.map((message, index) => (
                    <p
                      key={`info-${index}`}
                      className="text-sublabel text-sm text-center"
                    >
                      {message}
                    </p>
                  ))}
                </div>
              )}
          </CardContent>
        </Card>
      </div>

      {/* Opportunities Card */}
      <Card ref={opportunitiesCardRef}>
        <CardContent className="p-2">
          <div className="flex items-start justify-start mb-6 gap-4">
            <Icon name="coin-line" size={32} color="white" />
            <h2 className="text-2xl font-bold text-white">
              Available Opportunities
            </h2>
          </div>
          <AvailableOpportunitiesTable
            selectedStrategyKeys={selectedStrategies.map(s => s.strategy.key)}
            onAddStrategy={handleAddStrategy}
            onRemoveStrategy={handleRemoveStrategy}
          />
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      <CreatePortfolioModal
        open={showConfirmModal}
        onOpenChange={setShowConfirmModal}
        selectedStrategies={selectedStrategies}
        initialFunding={initialFunding || 0n}
        onConfirm={async (onSuccess, onError) => {
          console.log('Creating portfolio...', selectedStrategies);

          try {
            if (!walletConnection) {
              throw new Error('Wallet not connected');
            }

            // Build the target allocation map expected by the contract
            const targetAllocation: Record<string, bigint> = {};
            for (const selected of selectedStrategies) {
              targetAllocation[selected.strategy.key] = BigInt(
                selected.allocation,
              );
            }

            const args = { targetAllocation };
            console.log('Args:', args);

            const getPoc26Brand = async () => {
              const res = await watcher?.queryOnce<
                Array<[string, { brand: Brand }]>
              >([Kind.Data, 'published.agoricNames.vbankAsset']);
              const found = res?.find(([name]) => name === 'upoc26');
              return found?.[1]?.brand;
            };

            const poc26Brand = await getPoc26Brand();

            if (!poc26Brand) {
              throw new Error('PoC26 brand not found');
            }

            const offerId = Date.now();

            // Prepare the give object with Access token
            const give: Record<string, { brand: Brand; value: bigint }> = {
              Access: { brand: poc26Brand, value: 1n },
            };

            // Add USDC deposit if initial funding amount is greater than 0
            if (initialFunding !== undefined && initialFunding > 0n) {
              const USDCBrand = usdcPurse?.brand;
              if (!USDCBrand) {
                throw new Error('USDC brand not found from purse');
              }

              const usdcAmount = {
                brand: USDCBrand as Brand<'nat'>,
                value: initialFunding,
              };

              give.Deposit = usdcAmount;
            }

            // Prepare the offer args
            const offerArgs: {
              targetAllocation: Record<string, bigint>;
              flow?: Array<{
                src: string;
                dest: string;
                amount: { brand: Brand; value: bigint };
              }>;
            } = { ...args };

            // Make the offer with promise-based approach
            const offerPromise = new Promise<void>((resolve, reject) => {
              walletConnection.makeOffer(
                {
                  source: 'agoricContract',
                  instancePath: [ymaxVersion],
                  callPipe: [['makeOpenPortfolioInvitation', []]],
                },
                { give },
                offerArgs,
                update => {
                  console.log('Create portfolio offer update', update);
                  if (
                    update.status === 'error' ||
                    update.status === 'rejected'
                  ) {
                    const errorMessage =
                      update.data?.message ||
                      update.data?.error ||
                      update.data ||
                      'Transaction failed';

                    reject(new Error(String(errorMessage)));
                  } else if (update.status === 'accepted') {
                    resolve();
                  }
                },
                offerId,
              );
            });

            await offerPromise;

            // Refresh portfolio data to pick up the new portfolio
            await refetchPortfolioData();

            onSuccess();

            toast({
              title: 'Portfolio Created',
              description: 'Your portfolio has been successfully created.',
              variant: 'default',
            });
          } catch (error) {
            console.error('Failed to create portfolio:', error);
            const errorMessage =
              error instanceof Error ? error.message : String(error);

            toast({
              title: 'Portfolio creation failed',
              description: errorMessage,
              variant: 'destructive',
            });
            onError();
          }
        }}
      />
    </div>
  );
};

export default CreatePortfolioView;
