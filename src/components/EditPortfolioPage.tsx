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
import { Trash, Lock, Unlock, Scale, ArrowRight } from 'lucide-react';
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

interface EditPortfolioPageProps {
  onBack?: () => void;
}

const EditPortfolioPage: React.FC<EditPortfolioPageProps> = ({ onBack }) => {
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
    if (unifiedPositions.length > 0) {
      const currentStrategies: SelectedStrategy[] = unifiedPositions.map(
        position => ({
          strategy: position.strategy,
          allocation: position.targetAllocation,
        }),
      );

      // Reset and initialize allocation model with current positions
      modelRef.current = createAllocationModel();
      currentStrategies.forEach(() => modelRef.current.addRow());

      const weights = currentStrategies.map(s => s.allocation);
      weights.forEach((weight, index) => {
        modelRef.current.setWeightAndRedistribute(index, weight);
      });

      setSelectedStrategies(currentStrategies);
      setCurrentStep('edit');
    }
  }, [unifiedPositions]);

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

  const handleClose = () => {
    setCurrentStep('edit');
    onBack?.();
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
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <EditPortfolioSummaryView
            selectedStrategies={selectedStrategies}
            changedStrategies={getChangedStrategies()}
            onConfirm={handleConfirmChanges}
            onBack={handleBackToEdit}
          />
        </div>
      </div>
    );
  }

  if (currentStep === 'interstitial') {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <EditPortfolioInterstitial
            selectedStrategies={selectedStrategies}
            onComplete={handleEditComplete}
          />
        </div>
      </div>
    );
  }

  if (currentStep === 'congratulations') {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <EditPortfolioCongratulations
            selectedStrategies={selectedStrategies}
          />
          <div className="flex justify-center mt-4">
            <Button onClick={handleClose}>Close</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#010B0E] to-[#0A131A] py-8">
      <div className="container mx-auto px-4">
        <div className="space-y-6">
          {/* Current Portfolio Section */}
          <div className="rounded-2xl bg-gradient-to-b from-[rgba(17,20,23,0.4)] to-[rgba(5,13,19,0.4)] backdrop-blur-md border border-[rgba(255,255,255,0.05)]">
            <div className="p-8 pb-4">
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
                    className="bg-[#0B303D] text-[#E3FEF3] border-0 hover:bg-[#0B303D]/80"
                    onClick={handleRebalance}
                  >
                    <Scale className="w-4 h-4 mr-2" />
                    Balance Evenly
                  </Button>
                  <Button className="bg-[#5DD4A5] text-[#0A0A0A] hover:bg-[#5DD4A5]/80 border-0">
                    Confirm Changes
                  </Button>
                </div>
              </div>
            </div>
            <div className="px-8 pb-8">
              {selectedStrategies.length === 0 ? (
                <div className="text-center py-8">
                  <Icon name="coin-line" size={32} color="white" />
                  <h4 className="text-md font-medium text-white mb-1">
                    Loading your portfolio...
                  </h4>
                  <p className="text-sublabel text-sm">
                    Please wait while we load your current positions
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Portfolio Allocation Table */}
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-b border-[rgba(255,255,255,0.05)] hover:bg-transparent">
                          <TableHead className="text-[#DEDEDE] font-medium text-xs tracking-wider h-12 px-6 w-[560px]">
                            Allocations
                          </TableHead>
                          <TableHead className="text-[#DEDEDE] font-medium text-xs tracking-wider h-12 px-6 w-[80px]">
                            Target
                          </TableHead>
                          <TableHead className="text-[#DEDEDE] font-medium text-xs tracking-wider h-12 px-6 w-[390px]">
                            Current
                          </TableHead>
                          <TableHead className="w-16 px-0"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedStrategies.map((selected, idx) => {
                          const locked = modelRef.current.getLocked(idx);
                          const lockDisabled =
                            !modelRef.current.freedom && !locked;
                          return (
                            <TableRow
                              key={selected.strategy.key}
                              className="border-b border-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.02)]"
                            >
                              {/* Allocations Column */}
                              <TableCell className="px-6 py-4 w-[560px]">
                                <div className="flex items-center space-x-3">
                                  {/* Protocol Icon */}
                                  {protocolIcons[selected.strategy.protocol] ? (
                                    <img
                                      src={
                                        protocolIcons[
                                          selected.strategy.protocol
                                        ]
                                      }
                                      alt={selected.strategy.protocol}
                                      className="w-8 h-8 object-contain"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                                      <span className="text-white font-semibold text-sm">
                                        {selected.strategy.protocol.charAt(0)}
                                      </span>
                                    </div>
                                  )}
                                  <div>
                                    {/* Protocol Name */}
                                    <div className="flex items-center space-x-2">
                                      <span className="text-white font-medium">
                                        {selected.strategy.protocol}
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
                                    {/* Complete Name & Chain */}
                                    <div className="text-sm text-slate-400 flex items-center space-x-2">
                                      <span>{selected.strategy.name}</span>
                                      <span> </span>
                                      <div className="flex items-center space-x-1">
                                        {chainIcons[
                                          selected.strategy.chain
                                        ] && (
                                          <img
                                            src={
                                              chainIcons[
                                                selected.strategy.chain
                                              ]
                                            }
                                            alt={selected.strategy.chain}
                                            className="w-4 h-4 object-contain"
                                          />
                                        )}
                                        <span>{selected.strategy.chain}</span>
                                      </div>
                                      <span> </span>
                                      <TvlDisplay
                                        strategyKey={selected.strategy.key}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </TableCell>

                              {/* Target Column */}
                              <TableCell className="px-6 py-4 w-[80px]">
                                <div className="flex items-center space-x-2">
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
                                    className="w-16 bg-slate-700/50 border-slate-600 text-white text-center text-sm"
                                    min={0}
                                    max={100}
                                    disabled={locked}
                                  />
                                  <span className="text-sm text-slate-400">
                                    %
                                  </span>
                                </div>
                              </TableCell>

                              {/* Current Column with Slider */}
                              <TableCell className="pl-6 pr-1 py-4 w-[390px]">
                                <div className="flex items-center space-x-6">
                                  {/* Slider with markers */}
                                  <div className="flex-1 min-w-[285px] max-w-[95%] mt-6">
                                    <div className="relative">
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
                                        className="w-full [&_[role=slider]]:h-[14px] [&_[role=slider]]:w-[14px] [&_[role=slider]]:bg-[#051D24] [&_[role=slider]]:border-[3px] [&_[role=slider]]:border-[#73F9C4] [&_[role=slider]]:rounded-full [&_[role=slider]]:shadow-none [&_[role=slider]]:z-10 [&_.relative]:h-[6px] [&_.absolute]:h-[6px] [&_.absolute]:bg-[#73F9C4] [&_.absolute]:rounded-full [&>.relative]:bg-[#0B303D] [&>.relative]:rounded-full"
                                      />
                                      {/* Slider track dots */}
                                      <div className="absolute top-0 w-full h-[6px] pointer-events-none">
                                        <div
                                          className="absolute w-1 h-1 bg-[#73F9C4] rounded-full"
                                          style={{
                                            left: '0%',
                                            top: '1px',
                                            transform: 'translateX(-50%)',
                                          }}
                                        ></div>
                                        <div
                                          className="absolute w-1 h-1 bg-[#73F9C4] rounded-full"
                                          style={{
                                            left: '20%',
                                            top: '1px',
                                            transform: 'translateX(-50%)',
                                          }}
                                        ></div>
                                        <div
                                          className="absolute w-1 h-1 bg-[#73F9C4] rounded-full"
                                          style={{
                                            left: '50%',
                                            top: '1px',
                                            transform: 'translateX(-50%)',
                                          }}
                                        ></div>
                                        <div
                                          className="absolute w-1 h-1 bg-[#73F9C4] rounded-full"
                                          style={{
                                            left: '70%',
                                            top: '1px',
                                            transform: 'translateX(-50%)',
                                          }}
                                        ></div>
                                        <div
                                          className="absolute w-1 h-1 bg-[#73F9C4] rounded-full"
                                          style={{
                                            left: '100%',
                                            top: '1px',
                                            transform: 'translateX(-50%)',
                                          }}
                                        ></div>
                                      </div>
                                    </div>
                                    {/* Slider markers */}
                                    <div className="flex justify-between mt-3 text-xs font-bold text-[#DEDEDE] uppercase">
                                      <span>0%</span>
                                      <span>20%</span>
                                      <span>50%</span>
                                      <span>70%</span>
                                      <span>100%</span>
                                    </div>
                                  </div>
                                  {/* Percentage display with lock */}
                                  <div className="flex items-center overflow-hidden border border-[#104455] rounded-lg bg-transparent h-8 w-24">
                                    <div className="px-3 py-1 flex items-center bg-transparent w-20 justify-between">
                                      <span className="text-sm font-semibold text-[#73F9C4] tracking-wider text-right min-w-[2ch]">
                                        {selected.allocation.toFixed(0)}
                                      </span>
                                      <span className="text-sm font-semibold text-[#438B9B]">
                                        %
                                      </span>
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
                                      className="w-8 h-8 bg-[#0B303D] border-l border-[#104455] flex items-center justify-center hover:bg-[#104455] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                      aria-label={locked ? 'Unlock' : 'Lock'}
                                      title={locked ? 'Unlock' : 'Lock'}
                                    >
                                      {locked ? (
                                        <Lock className="w-3.5 h-3.5 text-white" />
                                      ) : (
                                        <Unlock className="w-3.5 h-3.5 text-white" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </TableCell>

                              {/* Delete Button Column */}
                              <TableCell className="pl-1 pr-0 py-4">
                                <Button
                                  onClick={() =>
                                    handleRemoveStrategy(selected.strategy)
                                  }
                                  variant="ghost"
                                  size="sm"
                                  className="w-8 h-8 p-0 bg-[rgba(31,22,29,0.5)] border border-[#621E2A] rounded-lg hover:bg-[rgba(31,22,29,0.7)]"
                                >
                                  <Trash className="w-3.5 h-3.5 text-[#FF99A5]" />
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
            </div>
          </div>

          {/* Available Opportunities Section */}
          <div className="rounded-2xl bg-gradient-to-b from-[rgba(17,20,23,0.4)] to-[rgba(5,13,19,0.4)] backdrop-blur-md border border-[rgba(255,255,255,0.05)]">
            <div className="p-8">
              {/* Top Opportunities Section */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-white mb-4">
                  Top Opportunities
                </h3>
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

              {/* Available Opportunities Table */}
              <div>
                <h3 className="text-lg font-medium text-white mb-4">
                  Available Opportunities
                </h3>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Protocol</TableHead>
                        <TableHead>Pool</TableHead>
                        <TableHead>Chain</TableHead>
                        <TableHead>APY</TableHead>
                        <TableHead>TVL</TableHead>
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
                            <Button
                              variant="secondary"
                              size="sm"
                              className={`${
                                isStrategySelected(strategy) &&
                                'bg-slate-600 text-slate-300 cursor-not-allowed border-0'
                              }`}
                              onClick={() => handleAddStrategy(strategy)}
                              disabled={isStrategySelected(strategy)}
                            >
                              {isStrategySelected(strategy) ? 'Added' : 'Add'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditPortfolioPage;
