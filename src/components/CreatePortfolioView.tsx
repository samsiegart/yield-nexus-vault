import React, { useRef, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Target,
  Trash2,
  Plus,
  ArrowRight,
  Info,
  Lock,
  Unlock,
  Scale,
  Loader2,
} from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import Divider from '@/components/ui/divider';
import {
  createAllocationModel,
  type AllocationModel,
} from '@/lib/allocationModel';
import Icon from '@/components/ui/icon';
import StrategyCard from '@/components/StrategyCard';
import { useWalletManager } from '@/hooks/useWalletManager';
import { useWalletDialog } from '@/hooks/useWalletDialog';
// Lazy-load the Skip widget so it only downloads when needed
const SkipWidget = React.lazy(() =>
  import('@skip-go/widget').then(m => ({ default: m.Widget })),
);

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

// Component for displaying strategy APY in cards
const StrategyApyDisplay: React.FC<{ strategyKey: StrategyKey }> = ({
  strategyKey,
}) => {
  const { data: apy, isLoading } = useApy(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return (
    <span className="text-2xl font-bold text-green-400">{formatApy(apy)}</span>
  );
};

const CreatePortfolioView: React.FC = () => {
  const { walletConnection, chainStorageWatcher: watcher } = useAgoric();
  const { connectWallet, address, offlineSigner } = useWalletManager();
  const { openDialog } = useWalletDialog();
  const [selectedStrategies, setSelectedStrategies] = useState<
    SelectedStrategy[]
  >([]);
  const [initialFunding, setInitialFunding] = useState<bigint>(0n);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showGetUsdc, setShowGetUsdc] = useState(false);
  const [selectedChain, setSelectedChain] = useState('agoric');
  const modelRef = useRef<AllocationModel>(createAllocationModel());

  // Get top 3 strategies from available strategies
  // XXX: Hardcode for now before AI/Algo determines top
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

  const isTopStrategy = (strategy: BaseStrategy) => {
    return topStrategies.some(top => top.key === strategy.key);
  };

  const usdcPurse = usePurse('usdc');
  const availableBalance = usdcPurse?.currentAmount.value;

  const canCreatePortfolio =
    selectedStrategies.length > 0 &&
    totalAllocation === 100 &&
    (availableBalance ?? 0n) >= initialFunding;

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
                Build your diversified yield portfolio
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
          <h2 className="text-2xl font-bold text-white mb-6">
            Initial Funding
          </h2>
          <CardContent className="px-6 space-y-4">
            <div>
              <Label htmlFor="funding-chain" className="text-white text-sm">
                Funding Chain
              </Label>
              <Select value={selectedChain} onValueChange={setSelectedChain}>
                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                  <SelectValue placeholder="Select chain" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600 text-white">
                  {depositSourceChains.map(chain => (
                    <SelectItem
                      key={chain.id}
                      value={chain.id}
                      disabled={!chain.available}
                      className={`${
                        chain.available
                          ? 'text-white hover:bg-slate-700'
                          : 'text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {chain.name}
                      {!chain.available && ' (Coming Soon)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="funding-amount" className="text-white text-sm">
                Total Amount (USDC)
              </Label>
              <AmountInput
                decimalPlaces={6}
                value={initialFunding}
                onChange={(value: bigint) => setInitialFunding(value)}
                className="w-full bg-slate-700/50 border border-slate-600 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-md px-3 py-2 text-sm transition-colors"
              />
              <div className="mt-2 flex items-center justify-between">
                {walletConnection && selectedChain === 'agoric' && (
                  <p
                    className={`text-sm ${
                      availableBalance && initialFunding > availableBalance
                        ? 'text-red-400'
                        : 'text-slate-400'
                    }`}
                  >
                    Available Balance:{' '}
                    {availableBalance
                      ? stringifyValue(availableBalance, 'nat', 6)
                      : '0.00'}{' '}
                    USDC
                  </p>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="px-3 py-1 rounded-md text-xs"
                  onClick={() => setShowGetUsdc(true)}
                >
                  Get USDC
                </Button>
              </div>
            </div>

            <Button
              className="w-full"
              disabled={walletConnection && !canCreatePortfolio}
              onClick={() => clickCreatePortfolio()}
            >
              {walletConnection ? 'Create Portfolio' : 'Connect Wallet'}
            </Button>

            <div className="h-5 flex items-center justify-center">
              {availableBalance && initialFunding > availableBalance ? (
                <p className="text-red-400 text-sm text-center">
                  Insufficient balance for selected amount
                </p>
              ) : selectedStrategies.length === 0 ? (
                <p className="text-slate-400 text-sm text-center">
                  Add pools to enable creation
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Opportunities Card */}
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

      {/* Get USDC Modal (Skip Go Widget) */}
      <Dialog open={showGetUsdc} onOpenChange={setShowGetUsdc}>
        <DialogContent className="max-w-[520px] p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-700 ">
            <h3 className="text-white font-medium">Get USDC</h3>
            <p className="text-slate-400 text-sm">Bridge or swap into USDC.</p>
          </div>
          <div className="p-2">
            {/* Render only when modal open to avoid SSR issues */}
            {showGetUsdc && (
              <div className="w-full max-w-[500px] mx-auto">
                <React.Suspense
                  fallback={
                    <div className="h-[560px] flex items-center justify-center">
                      <Loader2
                        className="h-6 w-6 animate-spin text-slate-400"
                        aria-label="Loading"
                      />
                    </div>
                  }
                >
                  <SkipWidget
                    theme="dark"
                    brandColor="#3b82f6"
                    defaultRoute={{
                      // leave src flexible; users pick where funds are
                      destChainId: 'agoric-3',
                      // Default to USDC on Agoric (IBC denom from Noble)
                      destAssetDenom:
                        'ibc/FE98AAD68F02F03565E9FA39A5E627946699B2B07115889ED812D8BA639576A9',
                    }}
                    filter={{
                      destination: {
                        'agoric-3': [
                          'ibc/FE98AAD68F02F03565E9FA39A5E627946699B2B07115889ED812D8BA639576A9',
                        ],
                      },
                    }}
                    // If we have a connected Agoric address, use it for destination
                    connectedAddresses={
                      address ? { 'agoric-3': address } : undefined
                    }
                  />
                </React.Suspense>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreatePortfolioView;
