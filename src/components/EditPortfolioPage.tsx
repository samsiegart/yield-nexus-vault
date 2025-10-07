import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Lock, Unlock, Scale, Undo2 } from 'lucide-react';
import type { BaseStrategy, SelectedStrategy } from '@/types/portfolio';
import { Slider } from '@/components/ui/slider';
import {
  createAllocationModel,
  type AllocationModel,
} from '@/lib/allocationModel';
import Icon from '@/components/ui/icon';
import { useWalletManager } from '@/hooks/useWalletManager';
import { useWalletDialog } from '@/hooks/useWalletDialog';
import { usePortfolioPositions } from '@/hooks/usePortfolioPositions';
import { useAgoric } from '@agoric/react-components';
import { usePortfolioStore } from '@/store';
import { useToast } from '@/hooks/use-toast';
import EditPortfolioSummaryView from './EditPortfolioSummaryView';
import ApyDisplay from '@/components/shared/ApyDisplay';
import AvailableOpportunitiesTable from '@/components/shared/AvailableOpportunitiesTable';
import ProtocolIcon from '@/components/shared/ProtocolIcon';
import NetworkDisplay from '@/components/shared/NetworkDisplay';
import TruncatedText from '@/components/shared/TruncatedText';
import { capitalize } from '@/lib/utils';
import { stringifyValue } from '@agoric/web-components';
import Divider from './ui/divider';
import { ErrorState, LoadingState } from '@/components/shared/DataState';
import ProgressView from '@/components/shared/ProgressView';
import { useEditPortfolioStore } from '@/stores/useEditPortfolioStore';

type EditStep = 'edit' | 'summary' | 'interstitial';

interface EditPortfolioPageProps {}

const EditPortfolioPage: React.FC<EditPortfolioPageProps> = () => {
  const { address } = useWalletManager();
  const { openDialog } = useWalletDialog();
  const { walletConnection } = useAgoric();
  const { data } = usePortfolioStore();
  const { toast } = useToast();
  const {
    selectedStrategies,
    pendingStrategyToAdd,
    setSelectedStrategies,
    clearPendingStrategy,
    reset: resetStore,
  } = useEditPortfolioStore();
  const [currentStep, setCurrentStep] = useState<EditStep>('edit');
  const modelRef = useRef<AllocationModel>(createAllocationModel());
  const {
    positions: unifiedPositions,
    isLoading: isPositionsLoading,
    isError: positionsError,
    error: positionsErrorData,
  } = usePortfolioPositions();

  // Reset store on unmount
  useEffect(() => {
    return () => {
      resetStore();
    };
  }, [resetStore]);

  const { actualAllocationByKey, actualBalanceByKey } = useMemo(() => {
    return unifiedPositions.reduce<{
      actualAllocationByKey: Record<string, number>;
      actualBalanceByKey: Record<string, bigint>;
    }>(
      (acc, position) => {
        acc.actualAllocationByKey[position.key] = position.actualAllocation;
        acc.actualBalanceByKey[position.key] = position.balance;
        return acc;
      },
      { actualAllocationByKey: {}, actualBalanceByKey: {} },
    );
  }, [unifiedPositions]);

  const initialStrategies = useMemo<SelectedStrategy[]>(() => {
    return unifiedPositions.map(position => ({
      strategy: {
        ...position.strategy,
        protocol: position.strategy.protocolId,
        name: position.strategy.protocolName,
        chain: position.strategy.networkId,
      },
      allocation: position.targetAllocation,
    }));
  }, [unifiedPositions]);

  const hasPendingChanges = useMemo(() => {
    if (initialStrategies.length !== selectedStrategies.length) {
      return true;
    }

    const targetMap = initialStrategies.reduce<Record<string, number>>(
      (acc, strategy) => {
        acc[strategy.strategy.key] = strategy.allocation;
        return acc;
      },
      {},
    );

    return selectedStrategies.some(selected => {
      const target = targetMap[selected.strategy.key];
      if (target === undefined) {
        return true;
      }
      return (
        Math.round(target * 1000) !== Math.round(selected.allocation * 1000)
      );
    });
  }, [initialStrategies, selectedStrategies]);

  // Track if we've initialized strategies to prevent reset on refetches
  const hasInitializedRef = useRef(false);

  // Reset initialization flag when component mounts or wallet connects
  useEffect(() => {
    hasInitializedRef.current = false;
  }, [address]);

  // Load current portfolio positions into selectedStrategies (only on initial load)
  useEffect(() => {
    // Only initialize once when we first get data
    if (!hasInitializedRef.current && initialStrategies.length > 0) {
      hasInitializedRef.current = true;

      modelRef.current = createAllocationModel();
      initialStrategies.forEach(() => modelRef.current.addRow());

      const weights = initialStrategies.map(s => s.allocation);
      weights.forEach((weight, index) => {
        modelRef.current.setWeightAndRedistribute(index, weight);
      });

      setSelectedStrategies(initialStrategies);
      setCurrentStep('edit');
    } else if (
      !hasInitializedRef.current &&
      initialStrategies.length === 0 &&
      !isPositionsLoading
    ) {
      // Only set empty if we've confirmed there are no positions and we're not loading
      hasInitializedRef.current = true;
      setSelectedStrategies([]);
    }
  }, [initialStrategies, setSelectedStrategies, isPositionsLoading]);

  // Store reference for pending strategy handling
  const pendingStrategyRef = useRef<BaseStrategy | null>(null);

  // Handle pending strategy to add (from OpportunitiesView)
  useEffect(() => {
    console.debug('[EditPortfolioPage] Checking pending strategy:', {
      pendingStrategyToAdd,
      selectedStrategiesLength: selectedStrategies.length,
      initialStrategiesLength: initialStrategies.length,
      pendingRef: pendingStrategyRef.current,
    });

    // Only process if we have a pending strategy and haven't processed it yet
    // We need to wait for initialStrategies to be loaded first
    if (
      pendingStrategyToAdd &&
      pendingStrategyToAdd !== pendingStrategyRef.current &&
      // Wait until we've attempted to load initial strategies (even if empty)
      (initialStrategies.length > 0 || !isPositionsLoading)
    ) {
      console.debug(
        '[EditPortfolioPage] Adding pending strategy:',
        pendingStrategyToAdd,
      );
      pendingStrategyRef.current = pendingStrategyToAdd;

      // Add the strategy after a small delay to ensure selectedStrategies is populated
      setTimeout(() => {
        setSelectedStrategies(prev => {
          console.debug(
            '[EditPortfolioPage] Current strategies before add:',
            prev.length,
          );

          if (prev.some(s => s.strategy.key === pendingStrategyToAdd.key)) {
            console.debug(
              '[EditPortfolioPage] Strategy already exists, skipping',
            );
            return prev;
          }

          // If this is the first strategy and we have no existing positions, reset the model
          if (prev.length === 0 && initialStrategies.length === 0) {
            modelRef.current = createAllocationModel();
          }

          modelRef.current.addRow();
          const next = [
            ...prev,
            { strategy: pendingStrategyToAdd, allocation: 0 },
          ];
          const weights = modelRef.current.getWeights();
          const result = next.map((item, index) => ({
            ...item,
            allocation: weights[index] ?? item.allocation,
          }));

          console.debug(
            '[EditPortfolioPage] New strategies after add:',
            result.length,
          );
          return result;
        });
      }, 1);

      // Clear the pending strategy
      clearPendingStrategy();
    }
  }, [
    pendingStrategyToAdd,
    initialStrategies.length,
    isPositionsLoading,
    clearPendingStrategy,
    setSelectedStrategies,
    selectedStrategies.length,
  ]);

  // Calculate total allocation
  const totalAllocation = selectedStrategies.reduce(
    (sum, strategy) => sum + strategy.allocation,
    0,
  );

  const syncAllocationsFromModel = (list: SelectedStrategy[]) => {
    const weights = modelRef.current.getWeights();
    return list.map((item, index) => ({
      ...item,
      allocation: weights[index] ?? item.allocation,
    }));
  };

  const handleAddStrategy = (strategy: BaseStrategy) => {
    setSelectedStrategies(prev => {
      if (prev.some(s => s.strategy.key === strategy.key)) return prev;

      // If this is the first strategy and we have no existing positions, reset the model
      if (prev.length === 0 && initialStrategies.length === 0) {
        modelRef.current = createAllocationModel();
      }

      modelRef.current.addRow();
      const next = [...prev, { strategy, allocation: 0 }];
      return syncAllocationsFromModel(next);
    });
  };

  const handleRemoveStrategy = (strategy: BaseStrategy) => {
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
    setSelectedStrategies(prev => {
      const index = prev.findIndex(s => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      try {
        modelRef.current.setWeightAndRedistribute(index, allocation);
      } catch (e) {
        return prev;
      }
      return syncAllocationsFromModel(prev);
    });
  };

  const handleLockToggle = (strategy: BaseStrategy, locked: boolean) => {
    setSelectedStrategies(prev => {
      const index = prev.findIndex(s => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      try {
        modelRef.current.lock(index, locked);
      } catch (e) {
        return prev;
      }
      return syncAllocationsFromModel(prev.map(s => ({ ...s })));
    });
  };

  const handleRebalance = () => {
    setSelectedStrategies(prev => {
      modelRef.current.balanceUnlockedRows();
      return syncAllocationsFromModel(prev);
    });
  };

  const canEditPortfolio =
    selectedStrategies.length > 0 && totalAllocation === 100;

  const handlePreviewChanges = () => {
    if (!address) {
      openDialog();
    } else {
      setCurrentStep('summary');
    }
  };

  const handleConfirmChanges = async () => {
    setCurrentStep('interstitial');

    if (!walletConnection) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet to continue',
        variant: 'destructive',
      });
      setCurrentStep('edit');
      return;
    }

    if (!data?.portfolioOfferId) {
      toast({
        title: 'Portfolio Not Found',
        description: 'Unable to find your portfolio.',
        variant: 'destructive',
      });
      setCurrentStep('edit');
      return;
    }

    try {
      const targetAllocation: Record<string, bigint> = {};
      for (const selected of selectedStrategies) {
        targetAllocation[selected.strategy.key] = BigInt(selected.allocation);
      }

      const args = {
        targetAllocation,
        flow: [],
      };

      const offerId = Date.now();

      const offerSpec = {
        source: 'continuing',
        invitationMakerName: 'SimpleRebalance',
        previousOffer: data.portfolioOfferId,
      };

      const offerPromise = new Promise<void>((resolve, reject) => {
        const proposal = {
          give: {},
          want: {},
          exit: { onDemand: null },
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
        title: 'Reallocation Triggered',
        description: 'Your reallocation has been successfully triggered.',
        variant: 'success',
      });

      setCurrentStep('edit');
    } catch (error) {
      console.error('Edit portfolio failed:', error);

      const errorMessage =
        error instanceof Error ? error.message : String(error);

      toast({
        title: 'Reallocation Failed',
        description: errorMessage,
        variant: 'destructive',
      });

      setCurrentStep('edit');
    }
  };

  const handleBackToEdit = () => {
    setCurrentStep('edit');
  };

  // Render dialog content based on current step
  const renderDialogContent = () => {
    switch (currentStep) {
      case 'summary':
        return (
          <EditPortfolioSummaryView
            selectedStrategies={selectedStrategies}
            actualAllocationByKey={actualAllocationByKey}
            actualBalanceByKey={actualBalanceByKey}
            originalPositions={unifiedPositions.map(p => ({
              key: p.key,
              strategy: {
                protocolId: p.strategy.protocolId,
                protocolName: p.strategy.protocolName,
                networkId: p.strategy.networkId,
              },
            }))}
            onConfirm={handleConfirmChanges}
            onBack={handleBackToEdit}
          />
        );
      case 'interstitial':
        return (
          <ProgressView
            title="Reallocation in Progress"
            description={['Please approve the offer in your wallet.']}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className="space-y-2 container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Current Portfolio Section */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-medium text-white mb-1">
                    Edit Portfolio
                  </h2>
                  <p className="text-sm font-medium text-[#B4B4B4]">
                    Build your diversified yield portfolio
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      modelRef.current = createAllocationModel();
                      initialStrategies.forEach(() =>
                        modelRef.current.addRow(),
                      );
                      const weights = initialStrategies.map(s => s.allocation);
                      weights.forEach((weight, index) => {
                        modelRef.current.setWeightAndRedistribute(
                          index,
                          weight,
                        );
                      });
                      setSelectedStrategies(initialStrategies);
                    }}
                    disabled={!hasPendingChanges}
                  >
                    <Undo2 className="w-4 h-4 mr-2" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleRebalance}
                  >
                    <Scale className="w-4 h-4 mr-2" />
                    Balance Evenly
                  </Button>
                  <Button
                    onClick={handlePreviewChanges}
                    disabled={!canEditPortfolio}
                  >
                    Confirm Changes
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isPositionsLoading ? (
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
              ) : selectedStrategies.length === 0 ? (
                <div className="text-center py-8">
                  <Icon name="coin-line" size={32} color="white" />
                  <h4 className="text-md font-medium text-white mb-1">
                    No positions selected
                  </h4>
                  <p className="text-sublabel text-sm">
                    Add strategies below or reset to restore your portfolio
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Portfolio Allocation Table */}
                  <div className="overflow-x-auto mt-4">
                    <Table variant="lined">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Allocations</TableHead>
                          <TableHead>Current</TableHead>
                          <TableHead>Target</TableHead>
                          <TableHead className="w-16 px-0"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedStrategies.map((selected, idx) => {
                          const locked = modelRef.current.getLocked(idx);
                          const lockDisabled =
                            !modelRef.current.freedom && !locked;
                          return (
                            <TableRow key={selected.strategy.key}>
                              {/* Allocations Column */}
                              <TableCell className="px-6 py-4 w-[560px]">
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
                                        {capitalize(
                                          selected.strategy.protocolName,
                                        )}
                                      </span>
                                      <Badge
                                        variant="apy"
                                        className="uppercase tracking-wide text-xs font-bold"
                                      >
                                        <ApyDisplay
                                          strategyKey={selected.strategy.key}
                                        />
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 text-sublabel text-sm mt-1">
                                      <TruncatedText
                                        text={selected.strategy.name}
                                      />
                                      <span className="text-divider">|</span>
                                      <NetworkDisplay
                                        chainId={selected.strategy.chain}
                                        chainName={capitalize(
                                          selected.strategy.chain,
                                        )}
                                      />
                                      <span className="text-divider">|</span>
                                      <span className="truncate text-sublabel">
                                        {(() => {
                                          const balance =
                                            actualBalanceByKey[
                                              selected.strategy.key
                                            ] ?? 0n;
                                          return `$${stringifyValue(
                                            balance,
                                            'nat',
                                            6,
                                            2,
                                          )}`;
                                        })()}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </TableCell>

                              {/* Current Column */}
                              <TableCell className="px-6 py-4 w-[80px]">
                                <div className="flex items-center space-x-2">
                                  <span
                                    className="text-sm"
                                    style={{ color: 'hsla(0, 0%, 87%, 1)' }}
                                  >
                                    {Math.max(
                                      0,
                                      actualAllocationByKey[
                                        selected.strategy.key
                                      ] ?? 0,
                                    ).toFixed(2)}
                                    %
                                  </span>
                                </div>
                              </TableCell>

                              {/* Target Column with Slider */}
                              <TableCell className="pl-6 pr-1 py-4 w-[390px]">
                                <div className="mt-2 flex space-x-6">
                                  {/* Slider with markers */}
                                  <div className="mt-4 flex-1 min-w-[285px] max-w-[95%]">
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
                                    {/* Slider markers */}
                                    <div className="flex justify-between mt-2 text-sublabel text-xs">
                                      <span>0%</span>
                                      <span>20%</span>
                                      <span>50%</span>
                                      <span>70%</span>
                                      <span>100%</span>
                                    </div>
                                  </div>
                                  {/* Percentage input + lock */}
                                  <div className="flex items-stretch h-10 border border-control-border rounded-xl overflow-hidden">
                                    <Input
                                      type="number"
                                      value={selected.allocation}
                                      onChange={e =>
                                        handleAllocationChange(
                                          selected.strategy,
                                          Number.isFinite(
                                            Number(e.target.value),
                                          )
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
                                        handleLockToggle(
                                          selected.strategy,
                                          !locked,
                                        )
                                      }
                                      disabled={lockDisabled}
                                      className={`px-3 flex items-center justify-center border-l border-control-border bg-lock-bg ${
                                        locked
                                          ? 'text-badge-apy-text'
                                          : 'text-white'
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
                                </div>
                              </TableCell>

                              {/* Delete Button Column */}
                              <TableCell className="pl-1 pr-0 py-4">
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
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Total Allocation */}
              {selectedStrategies.length > 0 && (
                <>
                  <Divider className="mb-4" variant="muted" />
                  <div className="mt-4 flex justify-between items-center text-lg font-semibold">
                    <span className="text-white">Total Allocation:</span>
                    <span
                      className={`${
                        totalAllocation === 100
                          ? 'text-white'
                          : 'text-yellow-400'
                      }`}
                    >
                      {totalAllocation}%
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Opportunities Card */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-2xl font-bold text-white mb-6">
              Available Opportunities
            </h2>
            <AvailableOpportunitiesTable
              selectedStrategyKeys={selectedStrategies.map(s => s.strategy.key)}
              onAddStrategy={handleAddStrategy}
              onRemoveStrategy={handleRemoveStrategy}
            />
          </CardContent>
        </Card>
      </div>

      {/* Dialog for summary, interstitial, and congratulations steps */}
      <Dialog
        open={currentStep !== 'edit'}
        onOpenChange={open => {
          if (!open) {
            setCurrentStep('edit');
          }
        }}
      >
        <DialogContent className="w-fit max-w-[95vw] overflow-y-visible max-h-[90vh] grid grid-rows-[auto_1fr]">
          <div className="overflow-y-auto min-h-0">{renderDialogContent()}</div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EditPortfolioPage;
