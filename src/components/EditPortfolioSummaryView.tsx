import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { formatApy } from '@/lib/utils';
import { useApy } from '@/hooks/useStrategyMetrics';
import { protocolIcons, chainIcons } from '@/constants/icons';
import type { BaseStrategy, SelectedStrategy } from '@/types/portfolio';
import type { StrategyKey } from '@/constants/strategies';

interface ChangedStrategy {
  strategy: BaseStrategy;
  oldAllocation: number;
  newAllocation: number;
  isNew: boolean;
  isRemoved: boolean;
}

interface EditPortfolioSummaryViewProps {
  selectedStrategies: SelectedStrategy[];
  changedStrategies: ChangedStrategy[];
  onConfirm: () => void;
  onBack: () => void;
}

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

const EditPortfolioSummaryView: React.FC<EditPortfolioSummaryViewProps> = ({
  selectedStrategies,
  changedStrategies,
  onConfirm,
  onBack,
}) => {
  // Separate changes by type
  const newStrategies = changedStrategies.filter(c => c.isNew);
  const removedStrategies = changedStrategies.filter(c => c.isRemoved);
  const modifiedStrategies = changedStrategies.filter(
    c => !c.isNew && !c.isRemoved,
  );

  const hasChanges = changedStrategies.length > 0;

  const getChangeIcon = (change: ChangedStrategy) => {
    if (change.isNew) return <TrendingUp className="w-4 h-4 text-green-400" />;
    if (change.isRemoved)
      return <TrendingDown className="w-4 h-4 text-red-400" />;
    if (change.newAllocation > change.oldAllocation)
      return <TrendingUp className="w-4 h-4 text-green-400" />;
    if (change.newAllocation < change.oldAllocation)
      return <TrendingDown className="w-4 h-4 text-yellow-400" />;
    return <Minus className="w-4 h-4 text-slate-400" />;
  };

  const getChangeColor = (change: ChangedStrategy) => {
    if (change.isNew) return 'text-green-400';
    if (change.isRemoved) return 'text-red-400';
    if (change.newAllocation > change.oldAllocation) return 'text-green-400';
    if (change.newAllocation < change.oldAllocation) return 'text-yellow-400';
    return 'text-slate-400';
  };

  const getChangeText = (change: ChangedStrategy) => {
    if (change.isNew) return `+${change.newAllocation.toFixed(1)}%`;
    if (change.isRemoved) return `Removed`;
    const diff = change.newAllocation - change.oldAllocation;
    return diff > 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`;
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-medium font-heading text-white">
                Portfolio Changes Summary
              </h1>
              <p className="text-sublabel font-medium">
                Review your portfolio allocation changes before confirming
              </p>
            </div>
            <Button variant="ghost" onClick={onBack} className="text-slate-400">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!hasChanges ? (
            <div className="text-center py-14">
              <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <Minus className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">
                No Changes Detected
              </h3>
              <p className="text-sublabel mb-6">
                Your portfolio allocation remains the same
              </p>
              <Button onClick={onBack} variant="secondary">
                Back to Edit
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* New Strategies */}
              {newStrategies.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-white mb-4 flex items-center">
                    <TrendingUp className="w-5 h-5 text-green-400 mr-2" />
                    New Strategies ({newStrategies.length})
                  </h3>
                  <div className="space-y-3">
                    {newStrategies.map(change => (
                      <div
                        key={change.strategy.key}
                        className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {protocolIcons[change.strategy.protocol] ? (
                              <img
                                src={protocolIcons[change.strategy.protocol]}
                                alt={change.strategy.protocol}
                                className="w-8 h-8 object-contain"
                              />
                            ) : (
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                                <span className="text-white font-semibold text-sm">
                                  {change.strategy.protocol.charAt(0)}
                                </span>
                              </div>
                            )}
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-white font-medium">
                                  {change.strategy.protocol}{' '}
                                  {change.strategy.name}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="bg-slate-700 text-slate-300"
                                >
                                  <ApyDisplay
                                    strategyKey={change.strategy.key}
                                  />
                                </Badge>
                              </div>
                              <div className="text-sm text-slate-400">
                                {change.strategy.chain}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getChangeIcon(change)}
                            <span
                              className={`font-medium ${getChangeColor(change)}`}
                            >
                              {getChangeText(change)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Modified Strategies */}
              {modifiedStrategies.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-white mb-4 flex items-center">
                    <TrendingUp className="w-5 h-5 text-blue-400 mr-2" />
                    Modified Allocations ({modifiedStrategies.length})
                  </h3>
                  <div className="space-y-3">
                    {modifiedStrategies.map(change => (
                      <div
                        key={change.strategy.key}
                        className="p-4 bg-slate-900/50 border border-slate-700 rounded-lg"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {protocolIcons[change.strategy.protocol] ? (
                              <img
                                src={protocolIcons[change.strategy.protocol]}
                                alt={change.strategy.protocol}
                                className="w-8 h-8 object-contain"
                              />
                            ) : (
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                                <span className="text-white font-semibold text-sm">
                                  {change.strategy.protocol.charAt(0)}
                                </span>
                              </div>
                            )}
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-white font-medium">
                                  {change.strategy.protocol}{' '}
                                  {change.strategy.name}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="bg-slate-700 text-slate-300"
                                >
                                  <ApyDisplay
                                    strategyKey={change.strategy.key}
                                  />
                                </Badge>
                              </div>
                              <div className="text-sm text-slate-400">
                                {change.strategy.chain}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <div className="text-right">
                              <div className="text-sm text-slate-400">
                                {change.oldAllocation.toFixed(1)}% →{' '}
                                {change.newAllocation.toFixed(1)}%
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {getChangeIcon(change)}
                              <span
                                className={`font-medium ${getChangeColor(change)}`}
                              >
                                {getChangeText(change)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Removed Strategies */}
              {removedStrategies.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-white mb-4 flex items-center">
                    <TrendingDown className="w-5 h-5 text-red-400 mr-2" />
                    Removed Strategies ({removedStrategies.length})
                  </h3>
                  <div className="space-y-3">
                    {removedStrategies.map(change => (
                      <div
                        key={change.strategy.key}
                        className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {protocolIcons[change.strategy.protocol] ? (
                              <img
                                src={protocolIcons[change.strategy.protocol]}
                                alt={change.strategy.protocol}
                                className="w-8 h-8 object-contain opacity-50"
                              />
                            ) : (
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center opacity-50">
                                <span className="text-white font-semibold text-sm">
                                  {change.strategy.protocol.charAt(0)}
                                </span>
                              </div>
                            )}
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-white font-medium opacity-75">
                                  {change.strategy.protocol}{' '}
                                  {change.strategy.name}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="bg-slate-700 text-slate-300"
                                >
                                  <ApyDisplay
                                    strategyKey={change.strategy.key}
                                  />
                                </Badge>
                              </div>
                              <div className="text-sm text-slate-400">
                                {change.strategy.chain} •{' '}
                                {change.oldAllocation.toFixed(1)}%
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getChangeIcon(change)}
                            <span
                              className={`font-medium ${getChangeColor(change)}`}
                            >
                              {getChangeText(change)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Current Total Allocation */}
              <div className="mt-8 pt-6 border-t border-slate-700">
                <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-4">
                  <h4 className="text-lg font-medium text-white mb-4">
                    New Portfolio Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-400 mb-1">
                        Total Strategies
                      </p>
                      <p className="text-xl font-semibold text-white">
                        {selectedStrategies.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-400 mb-1">
                        Total Allocation
                      </p>
                      <p className="text-xl font-semibold text-green-400">
                        {selectedStrategies
                          .reduce((sum, s) => sum + s.allocation, 0)
                          .toFixed(1)}
                        %
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4">
                <Button
                  variant="ghost"
                  onClick={onBack}
                  className="text-slate-400"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Edit
                </Button>
                <Button onClick={onConfirm}>
                  Confirm Changes
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EditPortfolioSummaryView;
