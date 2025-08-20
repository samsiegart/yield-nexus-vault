import React, { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { ArrowRight, Wallet } from "lucide-react";
import StrategyCard from "@/components/StrategyCard";
import { useAgoric } from "@agoric/react-components";
import WalletConnection from "@/components/WalletConnection";
import { usePortfolioStore } from "@/store";
import EnterStrategyModal from "@/components/EnterStrategyModal";
import { BASE_STRATEGIES } from "@/constants/strategies";
import { useApy } from "@/hooks/useStrategyMetrics";
import { formatApy } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { BaseStrategy } from "@/types/portfolio";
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
import { useOptimizationSuggestions } from "@/hooks/useOptimizationSuggestions";
import YieldChart from "./YieldChart";
import { useNavigate } from "react-router-dom";

const StrategyDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { walletConnection } = useAgoric();
  const { data } = usePortfolioStore();
  const unifiedPositions = usePortfolioPositions();
  const { optimizationSuggestions, shouldRebalance, rebalanceGains } =
    useOptimizationSuggestions();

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
      <TableRow onClick={onClick}>
        <TableCell>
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
        </TableCell>
        <TableCell>{position.strategy.name}</TableCell>
        <TableCell>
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
        </TableCell>
        <TableCell className="font-semibold">{apyDisplay}</TableCell>
        <TableCell className="font-semibold">
          {position.targetAllocation.toFixed(0)}%
        </TableCell>
        <TableCell>
          <Badge
            variant="secondary"
            className={`${getPercentageBadgeColor(
              position.actualAllocation,
              position.targetAllocation
            )} text-xs`}
          >
            {position.actualAllocation.toFixed(2)}%
          </Badge>
        </TableCell>
        <TableCell className="font-semibold">
          ${stringifyValue(position.balance, "nat", 6, 2)}
        </TableCell>
      </TableRow>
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
                  {gainsValue >= 0 ? "+" : "-"}
                  {new Intl.NumberFormat(undefined, {
                    style: "currency",
                    currency: "USD",
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  }).format(Math.abs(gainsValue))}
                </div>
              </div>
              <div>
                <p className="uppercase text-xs text-label font-label mb-1">
                  Weekly Return
                </p>
                <div className="text-white">
                  {gainsValue >= 0 ? "+" : "-"}0%
                </div>
              </div>
            </div>
          </div>
          <Divider className="my-6" />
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
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Quick Deposit</DialogTitle>
                    <DialogDescription>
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
                      className="w-full"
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
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Quick Withdraw</DialogTitle>
                    <DialogDescription>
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
                      Total available to withdraw:{" "}
                      {stringifyValue(usdcBalance, "nat", 6, 2)} USDC
                    </p>
                    <Button
                      onClick={handleQuickWithdraw}
                      disabled={!withdrawAmount || Number(withdrawAmount) <= 0}
                      className="w-full"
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
        <Card className="max-h-fit px-0">
          {/* Portfolio Chart */}
          <div className="pb-4 relative">
            <YieldChart height="h-40" />
            {/* Fake bottom line extension */}
            <div
              className="absolute bottom-0 left-0"
              style={{
                bottom: "20.5px",
                left: "0px",
                width: "50px",
                height: "1.2px",
                backgroundColor: "rgba(255, 255, 255, 0.06)",
                zIndex: 10,
              }}
            />
          </div>

          <div className="px-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-white flex items-center space-x-2">
                <Badge variant="brand" className="mr-4">
                  <Icon name="stars" size={20} className="mr-2" />
                  Max
                </Badge>
                Optimization Suggestions
              </h2>
            </div>
            <div className="mb-6">
              {optimizationSuggestions.map((suggestion, index) => (
                <div
                  key={suggestion.id}
                  className={`mb-2 ${
                    index === 0 ? "border-suggestion-gradient" : ""
                  }`}
                >
                  <div className="flex flex-row items-center justify-between bg-page-bg rounded-xl p-4">
                    <div>
                      <div className="flex flex-row items-center space-x-2">
                        <h3 className="text-md font-medium text-white">
                          {suggestion.title}
                        </h3>
                        {index === 0 && (
                          <Badge variant="primary" className="text-xs">
                            <Icon name="stars" size={16} className="mr-2" />
                            Top
                          </Badge>
                        )}
                      </div>

                      <p className="text-sm/6 text-table-text ">
                        {suggestion.subtitle}
                      </p>
                    </div>
                    <div className="flex flex-row items-center space-x-6">
                      <p className="text-sm text-table-text">
                        <span className="text-white text-lg font-medium">
                          +
                          {new Intl.NumberFormat(undefined, {
                            style: "currency",
                            currency: "USD",
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          }).format(suggestion.gain)}
                        </span>{" "}
                        / year
                      </p>
                      <Button variant="secondary">Apply</Button>
                    </div>
                  </div>
                </div>
              ))}
              {shouldRebalance && (
                <div>
                  <div className="flex flex-row items-center justify-between bg-page-bg rounded-xl p-4">
                    <div>
                      <div className="flex flex-row items-center space-x-2">
                        <h3 className="text-md font-medium text-white">
                          Rebalance Portfolio
                        </h3>
                      </div>

                      <p className="text-sm/6 text-table-text ">
                        Adjust allocations to match your target percentages
                      </p>
                    </div>
                    <div className="flex flex-row items-center space-x-6">
                      <p className="text-sm text-table-text">
                        <span className="text-white text-lg font-medium">
                          +
                          {new Intl.NumberFormat(undefined, {
                            style: "currency",
                            currency: "USD",
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          }).format(rebalanceGains)}
                        </span>{" "}
                        / year potential impact
                      </p>
                      <Button>
                        <Icon name="refresh-line" size={16} />
                        Rebalance
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="mb-2 flex flex-row items-center justify-between">
              <h2 className="text-lg font-medium text-white">
                Top Opportunities
              </h2>
              <Button
                variant="ghost"
                onClick={() => {
                  navigate("/discover");
                }}
              >
                View All{" "}
                <Icon name="arrow-right-line" color="white" size={16} />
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
          </div>
        </Card>
      </div>

      {/* Distribution (Your Positions) */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-medium text-white">Current Portfolio</h2>
          <Button onClick={() => {}}>Change Allocation</Button>
        </div>

        {!walletConnection ? (
          <div>
            <Wallet className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              Connect Your Wallet
            </h3>
            <p className="text-slate-300 mb-6">
              Connect your wallet to view and manage your positions
            </p>
            <WalletConnection />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Protocol</TableHead>
                <TableHead>Pool</TableHead>
                <TableHead>Chain</TableHead>
                <TableHead>APY</TableHead>
                <TableHead>Target %</TableHead>
                <TableHead>Actual %</TableHead>
                <TableHead>Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unifiedPositions.map((position) => (
                <PositionRow key={position.key} position={position} />
              ))}
            </TableBody>
          </Table>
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

export default StrategyDashboard;
