import React, { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, Star, Wallet } from "lucide-react";
import { useAgoric } from "@agoric/react-components";
import WalletConnection from "@/components/WalletConnection";
import { usePortfolioStore } from "@/store";
import EnterStrategyModal from "@/components/EnterStrategyModal";
import { BASE_STRATEGIES } from "@/constants/strategies";
import { useApy } from "@/hooks/useStrategyMetrics";
import { formatApy } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { BaseStrategy } from "@/types/portfolio";
import type { StrategyKey } from "@/constants/strategies";
import { protocolIcons, chainIcons } from "@/constants/icons";
import { depositSourceChains } from "@/constants/chains";
import { useUSDCBalance } from "@/hooks/useUSDCBalance";
import { usePortfolioBalance } from "@/hooks/usePortfolioBalance";
import {
  usePortfolioPositions,
  type UnifiedPosition,
} from "@/hooks/usePortfolioPositions";
import { stringifyValue } from "@agoric/web-components";
import { usePurse } from "@/hooks/usePurse";
import Divider from "./ui/divider";
import Icon from "./ui/icon";

interface StrategyDashboardProps {
  onNavigateToOpportunities: () => void;
}

const StrategyDashboard: React.FC<StrategyDashboardProps> = ({
  onNavigateToOpportunities,
}) => {
  const { toast } = useToast();
  const { walletConnection } = useAgoric();
  const { data } = usePortfolioStore();
  const unifiedPositions = usePortfolioPositions();

  // TODO: calculate gains
  const gainsValue = 0;
  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [depositAmount, setDepositAmount] = useState("");

  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const usdcBalance = useUSDCBalance();
  const portfolioBalance = usePortfolioBalance();
  const usdcPurse = usePurse("usdc");

  // enter opportunity modal
  const [enterOpen, setEnterOpen] = useState(false);
  const [selectedEnterStrategy, setSelectedEnterStrategy] =
    useState<BaseStrategy | null>(null);

  const handleQuickWithdraw = () => {
    console.log(`Withdrawing $${withdrawAmount} USDC`);
    setShowWithdrawDialog(false);
    setWithdrawAmount("");
  };

  const handleQuickDeposit = () => {
    // This would handle the deposit logic
    console.log(`Depositing $${depositAmount} USDC`);
    const parsedAmount = Number(depositAmount) * 1_000_000;
    const depositAmountBigInt = BigInt(parsedAmount);
    if (!walletConnection) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet first.",
        variant: "destructive",
      });
      return;
    }
    if (depositAmountBigInt === 0n) {
      toast({
        title: "Invalid amount",
        description: "Please enter a non-zero amount.",
        variant: "destructive",
      });
      return;
    }
    if (!data?.portfolioOfferId) {
      toast({
        title: "Portfolio Not Found",
        description:
          "A portfolio must be created before making a quick deposit.",
        variant: "destructive",
      });
      return;
    }
    const USDCBrand = usdcPurse?.brand;
    if (!USDCBrand) {
      toast({
        title: "Missing brand",
        description: "Required brand (USDC) is not available in purses.",
        variant: "destructive",
      });
      return;
    }

    const offerId = Date.now();
    const usdcAmount = {
      brand: USDCBrand as Brand<"nat">,
      value: depositAmountBigInt,
    };

    walletConnection.makeOffer(
      {
        source: "continuing",
        invitationMakerName: "Rebalance",
        previousOffer: data.portfolioOfferId,
      },
      {
        give: {
          Deposit: usdcAmount,
        },
      },
      {
        flow: [
          {
            src: "<Deposit>",
            dest: "+agoric",
            amount: usdcAmount,
          },
        ],
      },
      (update) => {
        console.log("Deposit offer update", update);
        toast({
          title: `Offer ${update.status}`,
          // Show description only if message exists (e.g., Error objects)
          description:
            update.data &&
            typeof update.data === "object" &&
            "message" in update.data
              ? (update.data as { message: string }).message
              : undefined,
          variant:
            update.status === "error" || update.status === "rejected"
              ? "destructive"
              : update.status === "accepted"
              ? "success"
              : "default",
        });
      },
      offerId
    );
  };

  // Hard-coded Top Opportunities until live APYs are available
  const topAllocationKeys = ["Compound_Ethereum", "Aave_Arbitrum", "USDN"];

  const topStrategies = topAllocationKeys.map((key) =>
    BASE_STRATEGIES.find((s) => s.key === key)
  );

  const [selectedChain, setSelectedChain] = useState("agoric");

  //----------------------------------------------
  // Optimization suggestions (simple static logic for demo)
  //----------------------------------------------
  type Suggestion = {
    id: string;
    title: string;
    subtitle: string;
    gain: number;
    sourceKey: StrategyKey;
    targetKey: StrategyKey;
    percent: number;
  };

  // Helper function to determine badge color based on target vs actual percentage
  const getPercentageBadgeColor = (actual: number, target: number) => {
    return actual === target
      ? "bg-green-500/20 text-green-400 border-green-500/30"
      : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  };

  // Table row component to display a position with live APY fetched via useStrategyMetrics
  const PositionRow: React.FC<{
    position: UnifiedPosition;
    onClick?: () => void;
  }> = ({ position, onClick }) => {
    const { data: apy, isLoading } = useApy(position.key);
    const apyDisplay = isLoading || apy === undefined ? "—" : formatApy(apy);

    return (
      <tr
        key={position.key}
        className="border-b border-slate-700 hover:bg-slate-700/50 cursor-pointer"
        onClick={onClick}
      >
        <td className="py-3 pr-4">
          <div className="flex items-center space-x-2">
            {protocolIcons[position.strategy.protocol] ? (
              <img
                src={protocolIcons[position.strategy.protocol]}
                alt={position.strategy.protocol}
                className="w-5 h-5 object-contain"
              />
            ) : (
              <Badge>{position.strategy.protocol.charAt(0)}</Badge>
            )}
            <span>{position.strategy.protocol}</span>
          </div>
        </td>
        <td className="py-3 pr-4">{position.strategy.name}</td>
        <td className="py-3 pr-4">
          <div className="flex items-center space-x-2">
            {chainIcons[position.strategy.chain] && (
              <img
                src={chainIcons[position.strategy.chain]}
                alt={position.strategy.chain}
                className="w-5 h-5 object-contain"
              />
            )}
            <span>{position.strategy.chain}</span>
          </div>
        </td>
        <td className="py-3 pr-4 font-semibold text-green-400">{apyDisplay}</td>
        <td className="py-3 pr-4 font-semibold text-white">
          {position.targetAllocation.toFixed(0)}%
        </td>
        <td className="py-3 pr-4">
          <Badge
            variant="secondary"
            className={`${getPercentageBadgeColor(
              position.actualAllocation,
              position.targetAllocation
            )} text-xs`}
          >
            {position.actualAllocation.toFixed(2)}%
          </Badge>
        </td>
        <td className="py-3 pr-4 font-semibold text-white">
          ${stringifyValue(position.balance, "nat", 6, 2)}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row gap-1">
        {/* Portfolio Balance Section */}
        <Card className="max-h-fit">
          <div>
            <p className="uppercase text-xs text-label font-label mb-2">
              Total Portfolio Value
            </p>
            <h3 className="font-heading text-white text-5xl my-4">
              ${stringifyValue(portfolioBalance, "nat", 6, 2)}
            </h3>
            <div className="flex flex-row gap-12 my-4">
              <div>
                <p className="text-xs text-label font-label uppercase mb-1">
                  Total Yield
                </p>
                <div className="text-green-gains">
                  {gainsValue >= 0 ? "+" : "-"}$
                  {Math.abs(gainsValue).toLocaleString()}
                </div>
              </div>
              <div>
                <p className="uppercase text-xs text-label font-label mb-1">
                  Weekly Return
                </p>
                <div className="text-green-gains">
                  {gainsValue >= 0 ? "+" : "-"}$
                  {Math.abs(gainsValue).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
          <Divider className="my-8" />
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
                <DialogContent className="bg-slate-900 border-slate-700">
                  <DialogHeader>
                    <DialogTitle className="text-white">
                      Quick Deposit
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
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
                          {depositSourceChains.map((chain) => (
                            <SelectItem
                              key={chain.id}
                              value={chain.id}
                              disabled={!chain.available}
                              className={
                                chain.available
                                  ? ""
                                  : "opacity-50 cursor-not-allowed"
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
                      {selectedChain === "agoric" && usdcPurse && (
                        <p className="text-xs text-slate-400 mt-1">
                          Available:{" "}
                          {stringifyValue(
                            usdcPurse.currentAmount.value,
                            "nat",
                            6,
                            2
                          )}{" "}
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
                        onChange={(e) => setDepositAmount(e.target.value)}
                        className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-500"
                        placeholder="0"
                      />
                    </div>

                    {/* Current allocation list */}
                    <div className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-lg">
                      <p className="mb-2">Current allocation:</p>
                      <ul className="space-y-1">
                        {Object.values(unifiedPositions).map((position) => (
                          <li key={position.key}>
                            • {position.strategy.protocol}: $
                            {stringifyValue(position.balance, "nat", 6, 2)} |
                            Target {position.targetAllocation.toFixed(0)}%
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      onClick={handleQuickDeposit}
                      disabled={!depositAmount || Number(depositAmount) <= 0}
                      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0"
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
                <DialogContent className="bg-slate-900 border-slate-700">
                  <DialogHeader>
                    <DialogTitle className="text-white">
                      Quick Withdraw
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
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
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-500"
                        placeholder="0"
                      />
                    </div>

                    {/* Current allocation list */}
                    <div className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-lg">
                      <p className="mb-2">Current allocation:</p>
                      <ul className="space-y-1">
                        {unifiedPositions.map((position) => (
                          <li key={position.key}>
                            • {position.strategy.protocol}:{" "}
                            {position.targetAllocation.toFixed(0)}%
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="text-xs text-slate-400">
                      Total available to withdraw: $
                      {usdcBalance.toLocaleString()} USDC
                    </p>
                    <Button
                      onClick={handleQuickWithdraw}
                      disabled={!withdrawAmount || Number(withdrawAmount) <= 0}
                      className="w-full bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white border-0"
                    >
                      Confirm Withdraw
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </Card>

        {/* Yield Opportunities */}
        <Card className="max-h-fit">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-medium text-white flex items-center space-x-2">
              <Badge variant="brand" className="mr-4">
                <Icon name="stars" size={20} className="mr-2" />
                Max
              </Badge>
              Optimization Suggestions
            </h2>
          </div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-medium text-white">
              Top Opportunities
            </h2>
            <Button variant="ghost" onClick={onNavigateToOpportunities}>
              View All
              <Icon name="arrow-right-line" size={16} />
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topStrategies.map((strategy) => (
              <StrategyCard
                key={strategy.key}
                strategy={strategy}
                onEnter={() => {
                  setSelectedEnterStrategy(strategy);
                  setEnterOpen(true);
                }}
              />
            ))}
          </div>
        </Card>
      </div>

      {/* Distribution (Your Positions) */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-medium text-white">Current Portfolio</h2>
        </div>

        {!walletConnection ? (
          <Card>
            <CardContent className="text-center py-12">
              <Wallet className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                Connect Your Wallet
              </h3>
              <p className="text-slate-300 mb-6">
                Connect your wallet to view and manage your positions
              </p>
              <WalletConnection />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="overflow-x-auto">
              <table className="min-w-full text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 text-left">
                    <th className="py-3 pr-4">Protocol</th>
                    <th className="py-3 pr-4">Pool</th>
                    <th className="py-3 pr-4">Chain</th>
                    <th className="py-3 pr-4">APY</th>
                    <th className="py-3 pr-4">Target %</th>
                    <th className="py-3 pr-4">Actual %</th>
                    <th className="py-3 pr-4">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {unifiedPositions.map((position) => (
                    <PositionRow key={position.key} position={position} />
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </Card>

      <EnterStrategyModal
        strategy={
          selectedEnterStrategy
            ? {
                ...BASE_STRATEGIES.find(
                  (s) => s.key === selectedEnterStrategy.key
                ),
                ...selectedEnterStrategy,
              }
            : null
        }
        open={enterOpen}
        onOpenChange={setEnterOpen}
      />
    </div>
  );
};

const StrategyCard: React.FC<{
  strategy: BaseStrategy;
  onEnter: () => void;
}> = ({ strategy, onEnter }) => {
  const { data: apy, isLoading } = useApy(strategy.key);

  const displayApy =
    isLoading || apy === undefined ? (
      <div className="flex items-center">
        <div className="animate-spin h-4 w-4 border-2 border-green-400/60 border-t-transparent rounded-full" />
      </div>
    ) : (
      formatApy(apy)
    );

  return (
    <div className="p-4 border-borderCard border rounded-xl">
      <div className="flex items-center justify-between gap-4">
        {/* Protocol and Chain Icons with overlapping layout */}
        <div className="relative flex-shrink-0">
          {protocolIcons[strategy.protocol] && (
            <img
              src={protocolIcons[strategy.protocol]}
              alt="protocol"
              className="w-10 h-10"
            />
          )}
          {chainIcons[strategy.chain] && (
            <img
              src={chainIcons[strategy.chain]}
              alt="chain"
              className="w-5 h-5 absolute -bottom-1 -right-1"
            />
          )}
        </div>

        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold text-white whitespace-nowrap">
            {strategy.protocol} {strategy.name}
          </span>
          <span className="text-white text-xs font-medium">
            {strategy.name}
          </span>
        </div>

        <div className="text-lg font-bold text-green-gains">{displayApy}</div>

        <Button variant="secondary" size="sm" onClick={onEnter}>
          <Icon name="add-line" size={12} />
        </Button>
      </div>
    </div>
  );
};

export default StrategyDashboard;
