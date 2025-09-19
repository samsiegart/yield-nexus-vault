import React, { useRef, useState } from 'react';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AgoricChainStoragePathKind as Kind } from '@agoric/rpc';
// removed select UI in the deposit card for the new design
import { Trash2, ArrowRight, Info, Lock, Unlock, Scale } from 'lucide-react';
import { useAgoric, AmountInput } from '@agoric/react-components';
import { formatApy, formatUsdCompact } from '@/lib/utils';
import { BASE_STRATEGIES } from '@/constants/strategies';
import { depositSourceChains } from '@/constants/chains';
import { protocolIcons, chainIcons } from '@/constants/icons';
import { useApy, useTvl } from '@/hooks/useStrategyMetrics';
import type { BaseStrategy, SelectedStrategy } from '@/types/portfolio';
import type { StrategyKey } from '@/constants/strategies';
import { stringifyValue } from '@agoric/web-components';
import { usePurse } from '@/hooks/usePurse';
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
import { GetUsdcButton } from '@/components/GetUsdcButton';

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
    infoMessages.push('Add pools to enable creation');
  }

  if (totalAllocation !== 100 && selectedStrategies.length > 0) {
    validationErrors.push('Total allocation must equal 100%');
  }

  if (
    initialFunding &&
    initialFunding > 0n &&
    availableBalance !== undefined &&
    initialFunding > availableBalance
  ) {
    validationErrors.push('Insufficient balance for selected amount');
  }

  const canCreatePortfolio =
    validationErrors.length === 0 &&
    selectedStrategies.length > 0 &&
    initialFunding &&
    initialFunding > 0n;

  return { validationErrors, infoMessages, canCreatePortfolio };
};

const CreatePortfolioView: React.FC = () => {
  const { walletConnection, chainStorageWatcher: watcher } = useAgoric();
  const { openDialog } = useWalletDialog();
  const [selectedStrategies, setSelectedStrategies] = useState<
    SelectedStrategy[]
  >([]);
  const [initialFunding, setInitialFunding] = useState<bigint | undefined>(
    undefined,
  );
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const selectedChain = 'agoric';
  const modelRef = useRef<AllocationModel>(createAllocationModel());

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
        // ignore invalid operations (e.g., on locked rows) and keep prev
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
      // allocations may shift when unlocking; resync either way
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

  const usdcPurse = usePurse('usdc');
  const availableBalance = usdcPurse?.currentAmount.value;

  const { validationErrors, infoMessages, canCreatePortfolio } =
    usePortfolioValidation(
      selectedStrategies,
      totalAllocation,
      initialFunding,
      availableBalance,
    );

  const clickCreatePortfolio = () => {
    if (!walletConnection) {
      openDialog();
    } else {
      setShowConfirmModal(true);
    }
  };

  return (
    <div className="space-y-8">
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8">
        <div>
          <Card className="mb-6">
            <CardHeader>
              <h1 className="text-2xl font-medium font-heading text-white">
                Create Your Portfolio
              </h1>
              <p className="text-sublabel font-medium">
                Build your yield portfolio
              </p>
            </CardHeader>
            <CardContent>
              {selectedStrategies.length === 0 ? (
                <div className="text-center py-14">
                  <Icon name="coin-line" size={40} color="white" />
                  <h3 className="text-lg font-medium text-white mb-1">
                    No pools selected yet
                  </h3>
                  <p className="text-sublabel">
                    Add opportunities below to start building your portfolio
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
                                <TvlDisplay
                                  strategyKey={selected.strategy.key}
                                />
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
            </CardContent>
          </Card>
        </div>

        <Card className="max-h-fit">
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
                  onChange={(value: bigint) => setInitialFunding(value)}
                  className="w-full bg-transparent border-0 text-white font-heading text-6xl md:text-7xl leading-none p-0 focus:ring-0 focus:outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
                />
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-3 rounded-xl border border-borderCard text-white/90 hover:bg-white/5"
                onClick={() => setInitialFunding(availableBalance ?? 0n)}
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
            <div className="flex flex-col items-center justify-center space-y-1">
              {walletConnection && (
                <>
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
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Opportunities Card */}
      <Card>
        <CardContent className="p-6">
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
                  <TableRow
                    key={strategy.key}
                    selected={isStrategySelected(strategy)}
                  >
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
                      {isStrategySelected(strategy) ? (
                        <Button
                          key={`remove-${strategy.key}`}
                          variant="destructive"
                          onClick={() => handleRemoveStrategy(strategy)}
                        >
                          <Icon name="delete-bin-7-line" size={16} />
                          Remove
                        </Button>
                      ) : (
                        <Button
                          key={`add-${strategy.key}`}
                          variant="secondary"
                          onClick={() => handleAddStrategy(strategy)}
                        >
                          Add
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Portfolio Summary</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-300">Total Amount:</span>
              <span className="text-white font-semibold">
                $
                {initialFunding === 0n
                  ? '0'
                  : stringifyValue(initialFunding, 'nat', 6)}{' '}
                USDC
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-300">Pools Selected:</span>
              <span className="text-white font-semibold">
                {selectedStrategies.length}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-300">Funding Source:</span>
              <span className="text-white font-semibold">
                {
                  depositSourceChains.find(chain => chain.id === selectedChain)
                    ?.name
                }{' '}
                Wallet
              </span>
            </div>
          </div>

          <Button
            onClick={async () => {
              console.log('Creating portfolio...', selectedStrategies);

              if (!walletConnection) {
                console.error('Wallet not connected');
                return;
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
                console.error('PoC26 brand not found');
                return;
              }

              const offerId = Date.now();

              // Prepare the give object with Access token
              const give: Record<string, { brand: Brand; value: bigint }> = {
                Access: { brand: poc26Brand, value: 1n },
              };

              // Add USDC deposit if initial funding amount is greater than 0
              if (initialFunding > 0n) {
                const USDCBrand = usdcPurse?.brand;
                if (!USDCBrand) {
                  console.error('USDC brand not found from purse');
                  return;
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

              // Add flow if there's a deposit
              if (initialFunding > 0n) {
                const USDCBrand = usdcPurse?.brand;
                const usdcAmount = {
                  brand: USDCBrand as Brand<'nat'>,
                  value: initialFunding,
                };

                offerArgs.flow = [
                  {
                    src: '<Deposit>',
                    dest: '+agoric',
                    amount: usdcAmount,
                  },
                ];
              }

              // Make the offer
              walletConnection.makeOffer(
                {
                  source: 'agoricContract',
                  instancePath: ['ymax0'],
                  callPipe: [['makeOpenPortfolioInvitation', []]],
                },
                { give },
                offerArgs,
                update => {
                  console.log('Create portfolio offer update', update.data);
                },
                offerId,
              );
            }}
          >
            <span>Confirm Portfolio Creation</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-4 mt-4">
            <div className="flex items-start space-x-3">
              <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-slate-300 leading-relaxed">
                When you confirm this and authorize it with your wallet, the
                YMAX contract will orchestrate the transfers, bridging, and
                operations required to accomplish your request. For details
                click the information icon.
                <br />
                <br />
                Please be aware of smart contract and stablecoin risks. Digital
                assets involve risk and may lose value.
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreatePortfolioView;
