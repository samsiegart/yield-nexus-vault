import React, { useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AgoricChainStoragePathKind as Kind } from "@agoric/rpc";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Target,
  Trash2,
  Plus,
  ArrowRight,
  Info,
  Lock,
  Unlock,
  Scale,
} from "lucide-react";
import { useAgoric, AmountInput } from "@agoric/react-components";
import WalletConnection from "@/components/WalletConnection";
import { formatApy, formatUsdCompact } from "@/lib/utils";
import { BASE_STRATEGIES } from "@/constants/strategies";
import { depositSourceChains } from "@/constants/chains";
import { protocolIcons, chainIcons } from "@/constants/icons";
import { useApy, useTvl } from "@/hooks/useStrategyMetrics";
import type { BaseStrategy, SelectedStrategy } from "@/types/portfolio";
import type { StrategyKey } from "@/constants/strategies";
import { stringifyValue } from "@agoric/web-components";
import { usePurse } from "@/hooks/usePurse";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  createAllocationModel,
  type AllocationModel,
} from "@/lib/allocationModel";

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
  const [selectedStrategies, setSelectedStrategies] = useState<
    SelectedStrategy[]
  >([]);
  const [initialFunding, setInitialFunding] = useState<bigint>(0n);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedChain, setSelectedChain] = useState("agoric");
  const modelRef = useRef<AllocationModel>(createAllocationModel());

  // Get top 3 strategies from available strategies
  // XXX: Hardcode for now before AI/Algo determines top
  const topStrategies = [...BASE_STRATEGIES].slice(0, 3);

  // Calculate total allocation
  const totalAllocation = selectedStrategies.reduce(
    (sum, strategy) => sum + strategy.allocation,
    0
  );

  const syncAllocationsFromModel = (list: SelectedStrategy[]) => {
    const weights = modelRef.current.getWeights();
    return list.map((item, index) => ({
      ...item,
      allocation: weights[index] ?? item.allocation,
    }));
  };

  const handleAddStrategy = (strategy: BaseStrategy) => {
    setSelectedStrategies((prev) => {
      if (prev.some((s) => s.strategy.key === strategy.key)) return prev;
      modelRef.current.addRow();
      const next = [...prev, { strategy, allocation: 0 }];
      return syncAllocationsFromModel(next);
    });
  };

  const handleRemoveStrategy = (strategy: BaseStrategy) => {
    setSelectedStrategies((prev) => {
      const index = prev.findIndex((s) => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      modelRef.current.deleteRow(index);
      const next = prev.filter((_, i) => i !== index);
      return syncAllocationsFromModel(next);
    });
  };

  const handleAllocationChange = (
    strategy: BaseStrategy,
    allocation: number
  ) => {
    setSelectedStrategies((prev) => {
      const index = prev.findIndex((s) => s.strategy.key === strategy.key);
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
    setSelectedStrategies((prev) => {
      const index = prev.findIndex((s) => s.strategy.key === strategy.key);
      if (index < 0) return prev;
      try {
        modelRef.current.lock(index, locked);
      } catch (e) {
        return prev;
      }
      // allocations may shift when unlocking; resync either way
      return syncAllocationsFromModel(prev.map((s) => ({ ...s })));
    });
  };

  const handleRebalance = () => {
    setSelectedStrategies((prev) => {
      modelRef.current.balanceUnlockedRows();
      return syncAllocationsFromModel(prev);
    });
  };

  const isStrategySelected = (strategy: BaseStrategy) => {
    return selectedStrategies.some(
      (selected) => selected.strategy.key === strategy.key
    );
  };

  const isTopStrategy = (strategy: BaseStrategy) => {
    return topStrategies.some((top) => top.key === strategy.key);
  };

  const usdcPurse = usePurse("usdc");
  const availableBalance = usdcPurse?.currentAmount.value;

  const canCreatePortfolio =
    selectedStrategies.length > 0 &&
    totalAllocation === 100 &&
    (availableBalance ?? 0n) >= initialFunding;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">
          Create Your Portfolio
        </h1>
        <p className="text-slate-400">Build your diversified yield portfolio</p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8">
        {/* Your Portfolio */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">Your Portfolio</h2>

          <Card className="bg-slate-800/60 border-slate-700 mb-6">
            <CardContent className="p-6">
              {!walletConnection ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Target className="w-6 h-6 text-slate-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Connect Your Wallet
                  </h3>
                  <p className="text-slate-400 mb-6">
                    Connect your wallet to start building your portfolio
                  </p>
                  <WalletConnection />
                </div>
              ) : selectedStrategies.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Target className="w-6 h-6 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">
                    No pools selected yet
                  </h3>
                  <p className="text-slate-400">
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
                                  {selected.strategy.protocol}{" "}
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
                                {selected.strategy.chain} •{" "}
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
                                onChange={(e) =>
                                  handleAllocationChange(
                                    selected.strategy,
                                    Number.isFinite(Number(e.target.value))
                                      ? Number(e.target.value)
                                      : 0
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
                                  ? "border-green-500 text-green-400 hover:bg-green-500/10"
                                  : "border-slate-600 text-slate-300 hover:bg-slate-700/50"
                              } disabled:opacity-50 disabled:cursor-not-allowed`}
                              aria-label={locked ? "Unlock" : "Lock"}
                              title={locked ? "Unlock" : "Lock"}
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
                            onValueChange={(val) =>
                              handleAllocationChange(
                                selected.strategy,
                                val[0] ?? 0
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
                          ? "text-green-400"
                          : "text-yellow-400"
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

        {/* Initial Funding */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">
            Initial Funding
          </h2>

          <Card className="bg-slate-800/60 border-slate-700">
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="funding-chain" className="text-white text-sm">
                  Funding Chain
                </Label>
                <Select value={selectedChain} onValueChange={setSelectedChain}>
                  <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                    <SelectValue placeholder="Select chain" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600 text-white">
                    {depositSourceChains.map((chain) => (
                      <SelectItem
                        key={chain.id}
                        value={chain.id}
                        disabled={!chain.available}
                        className={`${
                          chain.available
                            ? "text-white hover:bg-slate-700"
                            : "text-slate-500 cursor-not-allowed"
                        }`}
                      >
                        {chain.name}
                        {!chain.available && " (Coming Soon)"}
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
                {walletConnection && selectedChain === "agoric" && (
                  <p
                    className={`text-sm mt-1 ${
                      availableBalance && initialFunding > availableBalance
                        ? "text-red-400"
                        : "text-slate-400"
                    }`}
                  >
                    Available Balance:{" "}
                    {availableBalance
                      ? stringifyValue(availableBalance, "nat", 6)
                      : "0.00"}{" "}
                    USDC
                  </p>
                )}
              </div>

              <Button
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
                disabled={!canCreatePortfolio}
                onClick={() => setShowConfirmModal(true)}
              >
                Create Portfolio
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
      </div>

      {/* Top Opportunities */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-6">
          Top Opportunities
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {topStrategies.map((strategy) => (
            <Card
              key={strategy.key}
              className={`bg-slate-800/60 border-slate-700 hover:bg-slate-700/60 transition-all ${
                isStrategySelected(strategy) ? "ring-2 ring-orange-500" : ""
              }`}
            >
              <CardContent className="p-4 flex flex-col h-full">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {protocolIcons[strategy.protocol] && (
                      <img
                        src={protocolIcons[strategy.protocol]}
                        alt="protocol"
                        className="w-5 h-5"
                      />
                    )}
                    {chainIcons[strategy.chain] && (
                      <img
                        src={chainIcons[strategy.chain]}
                        alt="chain"
                        className="w-5 h-5"
                      />
                    )}
                    <span className="font-semibold text-white">
                      {strategy.protocol} {strategy.name}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-green-400">
                    <StrategyApyDisplay strategyKey={strategy.key} />
                  </div>
                </div>
                <div className="flex-1" />
                <Button
                  size="sm"
                  className={`rounded-full px-5 py-1 self-center mt-4 ${
                    !walletConnection || isStrategySelected(strategy)
                      ? "bg-slate-600 text-slate-300 cursor-not-allowed"
                      : "bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
                  }`}
                  onClick={() => handleAddStrategy(strategy)}
                  disabled={!walletConnection || isStrategySelected(strategy)}
                >
                  {!walletConnection ? (
                    "Connect Wallet"
                  ) : isStrategySelected(strategy) ? (
                    "Added to Portfolio"
                  ) : (
                    <>
                      <Plus className="w-3 h-3 mr-1" />
                      Add
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* All Opportunities */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-6">
          All Opportunities
        </h2>

        <Card className="bg-slate-800/60 border-slate-700">
          <CardContent className="overflow-x-auto">
            <table className="min-w-full text-sm text-slate-300">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-left">
                  <th className="py-3 pl-6 pr-2">Protocol</th>
                  <th className="py-3 px-2">Pool</th>
                  <th className="py-3 px-2">Chain</th>
                  <th className="py-3 px-2">APY</th>
                  <th className="py-3 px-2">TVL</th>
                  <th className="py-3 px-2">Min</th>
                  <th className="py-3 pl-2 pr-6">Action</th>
                </tr>
              </thead>
              <tbody>
                {BASE_STRATEGIES.map((strategy) => (
                  <tr
                    key={strategy.key}
                    className={`border-b border-slate-700 hover:bg-slate-700/50 ${
                      isTopStrategy(strategy)
                        ? "bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10"
                        : ""
                    }`}
                  >
                    <td className="py-3 pl-6 pr-2">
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
                    </td>
                    <td className="py-3 px-2">{strategy.name}</td>
                    <td className="py-3 px-2">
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
                    </td>
                    <td className="py-3 px-2 font-semibold text-green-400">
                      <ApyDisplay strategyKey={strategy.key} />
                    </td>
                    <td className="py-3 px-2">
                      <TvlDisplay strategyKey={strategy.key} />
                    </td>
                    <td className="py-3 px-2">
                      <span className="text-slate-400">TBD</span>
                    </td>
                    <td className="py-3 pl-2 pr-6">
                      <Button
                        className={`py-1 px-3 text-xs ${
                          !walletConnection || isStrategySelected(strategy)
                            ? "bg-slate-600 text-slate-300 cursor-not-allowed border-0"
                            : "bg-orange-600 hover:bg-orange-700 text-white border-0"
                        }`}
                        onClick={() => handleAddStrategy(strategy)}
                        disabled={
                          !walletConnection || isStrategySelected(strategy)
                        }
                      >
                        {!walletConnection ? (
                          "Connect Wallet"
                        ) : isStrategySelected(strategy) ? (
                          "Added"
                        ) : (
                          <>
                            <Plus className="w-3 h-3 mr-1" />
                            Add
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Modal */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">
              Portfolio Summary
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-300">Total Amount:</span>
              <span className="text-white font-semibold">
                $
                {initialFunding === 0n
                  ? "0"
                  : stringifyValue(initialFunding, "nat", 6)}{" "}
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
                  depositSourceChains.find(
                    (chain) => chain.id === selectedChain
                  )?.name
                }{" "}
                Wallet
              </span>
            </div>
          </div>

          <Button
            className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white mt-6"
            onClick={async () => {
              console.log("Creating portfolio...", selectedStrategies);

              if (!walletConnection) {
                console.error("Wallet not connected");
                return;
              }

              // Build the target allocation map expected by the contract
              const targetAllocation: Record<string, bigint> = {};
              for (const selected of selectedStrategies) {
                targetAllocation[selected.strategy.key] = BigInt(
                  selected.allocation
                );
              }

              const args = { targetAllocation };
              console.log("Args:", args);

              const getPoc26Brand = async () => {
                const res = await watcher?.queryOnce<
                  Array<[string, { brand: Brand }]>
                >([Kind.Data, "published.agoricNames.vbankAsset"]);
                const found = res?.find(([name]) => name === "upoc26");
                return found?.[1]?.brand;
              };

              const poc26Brand = await getPoc26Brand();

              if (!poc26Brand) {
                console.error("PoC26 brand not found");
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
                  console.error("USDC brand not found from purse");
                  return;
                }

                const usdcAmount = {
                  brand: USDCBrand as Brand<"nat">,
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
                  brand: USDCBrand as Brand<"nat">,
                  value: initialFunding,
                };

                offerArgs.flow = [
                  {
                    src: "<Deposit>",
                    dest: "+agoric",
                    amount: usdcAmount,
                  },
                ];
              }

              // Make the offer
              walletConnection.makeOffer(
                {
                  source: "agoricContract",
                  instancePath: ["ymax0"],
                  callPipe: [["makeOpenPortfolioInvitation", []]],
                },
                { give },
                offerArgs,
                (update) => {
                  console.log("Create portfolio offer update", update.data);
                },
                offerId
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
