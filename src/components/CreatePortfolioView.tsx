import React, { useRef, useState, useMemo } from 'react';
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
import { ArrowRight, Info, Lock, Unlock, Scale } from 'lucide-react';
import { useAgoric, AmountInput } from '@agoric/react-components';
import { formatApy, formatUsdCompact } from '@/lib/utils';
import { depositSourceChains } from '@/constants/chains';
import { protocolIcons, chainIcons } from '@/constants/icons';
import { useApy } from '@/hooks/useStrategyMetrics';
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
import { useWalletDialog } from '@/hooks/useWalletDialog';
import { GetUsdcButton } from '@/components/GetUsdcButton';
import { useInstruments } from '@/hooks/useInstruments';

// Component for displaying APY with loading state
const ApyDisplay: React.FC<{ strategyKey: StrategyKey }> = ({
  strategyKey,
}) => {
  const { data: apy, isLoading } = useApy(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span>{formatApy(apy)}</span>;
};

// Component for displaying TVL with loading state
const TvlDisplay: React.FC<{ strategyKey: StrategyKey }> = ({
  strategyKey,
}) => {
  // TODO: fetch real TVL from YDS
  return <span>{formatUsdCompact(0)}</span>;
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

  const { instruments: rawInstruments } = useInstruments();
  const instruments = useMemo(
    () =>
      rawInstruments.map(instrument => ({
        key: instrument.id,
        protocol: instrument.protocol?.id ?? instrument.id,
        protocolLabel:
          instrument.protocol?.name ?? instrument.protocol?.id ?? instrument.id,
        name: instrument.id,
        chain: instrument.network?.id ?? '',
        chainLabel: instrument.network?.name ?? instrument.network?.id ?? '',
      })),
    [rawInstruments],
  );

  return (
    <div className="space-y-8">
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8">
        <div>
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-medium font-heading text-white">
                    Create Your Portfolio
                  </h1>
                  <p className="text-sublabel font-medium">
                    Build your yield portfolio
                  </p>
                </div>
                {selectedStrategies.length > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleRebalance}
                  >
                    <Scale className="w-4 h-4 mr-2" />
                    Balance Evenly
                  </Button>
                )}
              </div>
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
                <div className="mt-5 md:grid md:grid-cols-[max-content_1fr_auto_auto] md:gap-y-5 md:gap-x-3">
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
                          {protocolIcons[selected.strategy.protocol] ? (
                            <img
                              src={protocolIcons[selected.strategy.protocol]}
                              alt={selected.strategy.protocol}
                              className="w-8 h-8 object-contain"
                            />
                          ) : (
                            <Badge>
                              {selected.strategy.protocol.charAt(0)}
                            </Badge>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-white font-semibold truncate">
                                {selected.strategy.protocol}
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
                              <span>{selected.strategy.name}</span>
                              <span className="text-divider">|</span>
                              <div className="flex items-center gap-1">
                                {chainIcons[selected.strategy.chain] && (
                                  <img
                                    src={chainIcons[selected.strategy.chain]}
                                    alt={selected.strategy.chain}
                                    className="w-4 h-4 object-contain"
                                  />
                                )}
                                <span className="truncate max-w-[140px]">
                                  {selected.strategy.chain}
                                </span>
                              </div>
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
                          <div className="mt-1 flex justify-between text-sublabel text-xs">
                            <span>0%</span>
                            <span>20%</span>
                            <span>50%</span>
                            <span>70%</span>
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
                              locked ? 'text-green-400' : 'text-slate-300'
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

              {/* Total Allocation */}
              {selectedStrategies.length > 0 && (
                <div className="mt-4 pt-4">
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
                {instruments.map(strategy => (
                  <TableRow
                    key={strategy.key}
                    selected={isStrategySelected(strategy)}
                  >
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {protocolIcons[strategy.protocol] ? (
                          <img
                            src={protocolIcons[strategy.protocol]}
                            alt={strategy.protocolLabel}
                            className="w-5 h-5 object-contain"
                          />
                        ) : (
                          <Badge>{strategy.protocolLabel.charAt(0)}</Badge>
                        )}
                        <span>{strategy.protocolLabel}</span>
                      </div>
                    </TableCell>
                    <TableCell>{strategy.key}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {chainIcons[strategy.chain] && (
                          <img
                            src={chainIcons[strategy.chain]}
                            alt={strategy.chainLabel}
                            className="w-5 h-5 object-contain"
                          />
                        )}
                        <span>{strategy.chainLabel}</span>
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
