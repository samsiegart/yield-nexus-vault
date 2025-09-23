import React, { useRef, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Target,
  Trash2,
  Plus,
  ArrowRight,
  Info,
  Lock,
  Unlock,
  Scale,
} from 'lucide-react';
import { formatApy, formatUsdCompact } from '@/lib/utils';
import { BASE_STRATEGIES } from '@/constants/strategies';
import { protocolIcons, chainIcons } from '@/constants/icons';
import { useApy, useTvl } from '@/hooks/useStrategyMetrics';
import type { BaseStrategy, SelectedStrategy } from '@/types/portfolio';
import type { StrategyKey } from '@/constants/strategies';
import { Slider } from '@/components/ui/slider';
import Divider from '@/components/ui/divider';
import {
  createAllocationModel,
  type AllocationModel,
} from '@/lib/allocationModel';
import Icon from '@/components/ui/icon';
import StrategyCard from '@/components/StrategyCard';
import { useWalletManager } from '@/hooks/useWalletManager';
import { useWalletDialog } from '@/hooks/useWalletDialog';
import { usePortfolioPositions } from '@/hooks/usePortfolioPositions';
import EditPortfolioSummaryView from './EditPortfolioSummaryView';
import EditPortfolioInterstitial from './EditPortfolioInterstitial';
import EditPortfolioCongratulations from './EditPortfolioCongratulations';

// Component for displaying APY with loading state
const ApyDisplay: React.FC<{ strategyKey: StrategyKey }> = ({
  strategyKey,
}) => {
  const { data: apy, isLoading } = useApy(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span className="text-green-400">{formatApy(apy)}</span>;
};

// Component for displaying TVL with loading state
const TvlDisplay: React.FC<{ strategyKey: StrategyKey }> = ({
  strategyKey,
}) => {
  const { data: tvl, isLoading } = useTvl(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span>{formatUsdCompact(tvl)}</span>;
};

type EditStep = 'edit' | 'summary' | 'interstitial' | 'congratulations';

const EditPortfolioView: React.FC = () => {
  const { address } = useWalletManager();
  const { openDialog } = useWalletDialog();
  const [selectedStrategies, setSelectedStrategies] = useState<
    SelectedStrategy[]
  >([]);
  const [currentStep, setCurrentStep] = useState<EditStep>('edit');
  const modelRef = useRef<AllocationModel>(createAllocationModel());
  const unifiedPositions = usePortfolioPositions();

  // Load current portfolio positions into selectedStrategies
  useEffect(() => {
    if (unifiedPositions.length > 0 && selectedStrategies.length === 0) {
      const currentStrategies: SelectedStrategy[] = unifiedPositions.map(
        position => ({
          strategy: position.strategy,
          allocation: position.targetAllocation,
        }),
      );

      // Initialize allocation model with current positions
      modelRef.current = createAllocationModel();
      currentStrategies.forEach(() => modelRef.current.addRow());

      const weights = currentStrategies.map(s => s.allocation);
      weights.forEach((weight, index) => {
        modelRef.current.setWeightAndRedistribute(index, weight);
      });

      setSelectedStrategies(currentStrategies);
    }
  }, [unifiedPositions, selectedStrategies.length]);

  // Get top 3 strategies from available strategies
  const topStrategies = [...BASE_STRATEGIES].slice(0, 3);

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

  const isStrategySelected = (strategy: BaseStrategy) => {
    return selectedStrategies.some(
      selected => selected.strategy.key === strategy.key,
    );
  };

  const isTopStrategy = (strategy: BaseStrategy) => {
    return topStrategies.some(top => top.key === strategy.key);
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

  const handleConfirmChanges = () => {
    setCurrentStep('interstitial');
  };

  const handleEditComplete = () => {
    setCurrentStep('congratulations');
  };

  const handleBackToEdit = () => {
    setCurrentStep('edit');
  };

  // Determine which strategies have changed
  const getChangedStrategies = () => {
    const changes: Array<{
      strategy: BaseStrategy;
      oldAllocation: number;
      newAllocation: number;
      isNew: boolean;
      isRemoved: boolean;
    }> = [];

    // Check for modified existing strategies
    unifiedPositions.forEach(position => {
      const newStrategy = selectedStrategies.find(
        s => s.strategy.key === position.key,
      );
      if (newStrategy) {
        if (newStrategy.allocation !== position.targetAllocation) {
          changes.push({
            strategy: position.strategy,
            oldAllocation: position.targetAllocation,
            newAllocation: newStrategy.allocation,
            isNew: false,
            isRemoved: false,
          });
        }
      } else {
        // Strategy was removed
        changes.push({
          strategy: position.strategy,
          oldAllocation: position.targetAllocation,
          newAllocation: 0,
          isNew: false,
          isRemoved: true,
        });
      }
    });

    // Check for new strategies
    selectedStrategies.forEach(selected => {
      const existingPosition = unifiedPositions.find(
        p => p.key === selected.strategy.key,
      );
      if (!existingPosition) {
        changes.push({
          strategy: selected.strategy,
          oldAllocation: 0,
          newAllocation: selected.allocation,
          isNew: true,
          isRemoved: false,
        });
      }
    });

    return changes;
  };

  // Render based on current step
  if (currentStep === 'summary') {
    return (
      <EditPortfolioSummaryView
        selectedStrategies={selectedStrategies}
        changedStrategies={getChangedStrategies()}
        onConfirm={handleConfirmChanges}
        onBack={handleBackToEdit}
      />
    );
  }

  if (currentStep === 'interstitial') {
    return (
      <EditPortfolioInterstitial
        selectedStrategies={selectedStrategies}
        onComplete={handleEditComplete}
      />
    );
  }

  if (currentStep === 'congratulations') {
    return (
      <EditPortfolioCongratulations selectedStrategies={selectedStrategies} />
    );
  }

  return (
    <div className="space-y-8">
      {/* Main Content */}
      <div>
        <Card className="mb-6">
          <CardHeader>
            <p className="text-sublabel font-medium">Edit Portfolio</p>
          </CardHeader>
          <CardContent>
            {selectedStrategies.length === 0 ? (
              <div className="text-center py-14">
                <Icon name="coin-line" size={40} color="white" />
                <h3 className="text-lg font-medium text-white mb-1">
                  Loading your portfolio...
                </h3>
                <p className="text-sublabel">
                  Please wait while we load your current positions
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="bg-slate-700 text-slate-200"
                    onClick={handleRebalance}
                  >
                    <Scale className="w-4 h-4 mr-2" />
                    Balance Evenly
                  </Button>
                </div>
                {selectedStrategies.map((selected, idx) => {
                  const locked = modelRef.current.getLocked(idx);
                  const lockDisabled = !modelRef.current.freedom && !locked;
                  return (
                    <div
                      key={selected.strategy.key}
                      className="p-4 bg-slate-900/50 border border-slate-700 rounded-lg space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                            <span className="text-white font-semibold text-sm">
                              {selected.strategy.protocol.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-white font-medium">
                                {selected.strategy.protocol}{' '}
                                {selected.strategy.name}
                              </span>
                              <Badge
                                variant="secondary"
                                className="bg-slate-700 text-slate-300"
                              >
                                <ApyDisplay
                                  strategyKey={selected.strategy.key}
                                />
                              </Badge>
                            </div>
                            <div className="text-sm text-slate-400">
                              {selected.strategy.chain} •{' '}
                              <TvlDisplay strategyKey={selected.strategy.key} />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-slate-400">
                              Allocation:
                            </span>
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
                              className="w-20 bg-slate-700/50 border-slate-600 text-white text-center"
                              min={0}
                              max={100}
                              disabled={locked}
                            />
                            <span className="text-sm text-slate-400">%</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleLockToggle(selected.strategy, !locked)
                            }
                            disabled={lockDisabled}
                            className={`p-1.5 rounded-md border ${
                              locked
                                ? 'border-green-500 text-green-400 hover:bg-green-500/10'
                                : 'border-slate-600 text-slate-300 hover:bg-slate-700/50'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                            aria-label={locked ? 'Unlock' : 'Lock'}
                            title={locked ? 'Unlock' : 'Lock'}
                          >
                            {locked ? (
                              <Lock className="w-4 h-4" />
                            ) : (
                              <Unlock className="w-4 h-4" />
                            )}
                          </button>
                          <Button
                            onClick={() =>
                              handleRemoveStrategy(selected.strategy)
                            }
                            variant="ghost"
                            size="sm"
                            className="text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="px-1">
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
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total Allocation */}
            {selectedStrategies.length > 0 && (
              <div className="mt-6 pt-4 border-t border-slate-700">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span className="text-white">Total Allocation:</span>
                  <span
                    className={`${
                      totalAllocation === 100
                        ? 'text-green-400'
                        : 'text-yellow-400'
                    }`}
                  >
                    {totalAllocation}%
                  </span>
                </div>
              </div>
            )}

            {/* Action Button */}
            <div className="mt-6">
              <Button
                className="w-full"
                disabled={address && !canEditPortfolio}
                onClick={handlePreviewChanges}
              >
                {address ? 'Preview Changes' : 'Connect Wallet'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Available Opportunities Section */}
        <Card>
          <CardContent className="p-6">
            {/* Top Opportunities Section */}
            <div className="mb-8">
              <h2 className="text-xl font-medium text-white mb-6">
                Top Opportunities
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {topStrategies.map(strategy => (
                  <StrategyCard
                    key={strategy.key}
                    strategy={strategy}
                    onEnter={() => handleAddStrategy(strategy)}
                  />
                ))}
              </div>
            </div>

            {/* Divider */}
            <Divider className="mb-8" />

            {/* Available Opportunities Section */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">
                Available Opportunities
              </h2>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Protocol</TableHead>
                      <TableHead>Pool</TableHead>
                      <TableHead>Chain</TableHead>
                      <TableHead>APY</TableHead>
                      <TableHead>TVL</TableHead>
                      <TableHead>Min</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {BASE_STRATEGIES.map(strategy => (
                      <TableRow key={strategy.key}>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            {protocolIcons[strategy.protocol] ? (
                              <img
                                src={protocolIcons[strategy.protocol]}
                                alt={strategy.protocol}
                                className="w-5 h-5 object-contain"
                              />
                            ) : (
                              <Badge>{strategy.protocol.charAt(0)}</Badge>
                            )}
                            <span>{strategy.protocol}</span>
                            {isTopStrategy(strategy) && (
                              <Badge className="bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs">
                                Top
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{strategy.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            {chainIcons[strategy.chain] && (
                              <img
                                src={chainIcons[strategy.chain]}
                                alt={strategy.chain}
                                className="w-5 h-5 object-contain"
                              />
                            )}
                            <span>{strategy.chain}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold text-green-400">
                          <ApyDisplay strategyKey={strategy.key} />
                        </TableCell>
                        <TableCell>
                          <TvlDisplay strategyKey={strategy.key} />
                        </TableCell>
                        <TableCell>
                          <span className="text-slate-400">TBD</span>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="secondary"
                            className={`${
                              isStrategySelected(strategy) &&
                              'bg-slate-600 text-slate-300 cursor-not-allowed border-0'
                            }`}
                            onClick={() => handleAddStrategy(strategy)}
                            disabled={isStrategySelected(strategy)}
                          >
                            {isStrategySelected(strategy) ? 'Applied' : 'Apply'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EditPortfolioView;
