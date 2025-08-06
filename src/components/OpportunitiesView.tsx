import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EnterStrategyModal from "@/components/EnterStrategyModal";
import { formatApy, formatUsdCompact } from "@/lib/utils";
import { BASE_STRATEGIES } from "@/constants/strategies";
import type { BaseStrategy } from "@/types/portfolio";
import { chainIcons, protocolIcons } from "@/constants/icons";
import { useApy, useTvl } from "@/hooks/useStrategyMetrics";

const OpportunitiesView: React.FC = () => {
  const [enterOpen, setEnterOpen] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<BaseStrategy | null>(
    null
  );

  const OpportunityRow: React.FC<{ strat: BaseStrategy }> = ({ strat }) => {
    const { data: apy, isLoading: apyLoading } = useApy(strat.key);
    const { data: tvl, isLoading: tvlLoading } = useTvl(strat.key);

    return (
      <tr className="border-b border-slate-700 hover:bg-slate-700/50">
        <td className="py-3 pr-4">
          <div className="flex items-center space-x-2">
            {protocolIcons[strat.protocol] ? (
              <img
                src={protocolIcons[strat.protocol]}
                alt="p"
                className="w-5 h-5"
              />
            ) : null}
            <span>{strat.protocol}</span>
          </div>
        </td>
        <td className="py-3 pr-4">{strat.name}</td>
        <td className="py-3 pr-4">
          <div className="flex items-center space-x-2">
            {chainIcons[strat.chain] && (
              <img src={chainIcons[strat.chain]} alt="c" className="w-5 h-5" />
            )}
            <span>{strat.chain}</span>
          </div>
        </td>
        <td className="py-3 pr-4 font-semibold text-green-400">
          {apyLoading ? "Loading..." : formatApy(apy)}
        </td>
        <td className="py-3 pr-4 align-middle">
          {tvlLoading ? "Loading..." : formatUsdCompact(tvl)}
        </td>
        {/* TODO: add min deposit */}
        <td className="py-3 pr-4">0</td>
        <td className="py-3 pr-4">
          <Button
            className="bg-orange-600 hover:bg-orange-700 text-white border-0 py-1 px-3 text-xs"
            onClick={() => {
              setSelectedStrategy(strat);
              setEnterOpen(true);
            }}
          >
            Enter
          </Button>
        </td>
      </tr>
    );
  };

  return (
    <>
      <Card className="bg-slate-800/60 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">
            All Available Opportunities
          </CardTitle>
          <CardDescription className="text-slate-400">
            Compare and sort available yield opportunities
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="min-w-full text-sm text-slate-300">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 text-left">
                <th className="py-3 pr-4">Protocol</th>
                <th className="py-3 pr-4">Pool</th>
                <th className="py-3 pr-4">Chain</th>
                <th className="py-3 pr-4">APY</th>
                <th className="py-3 pr-4">TVL</th>
                <th className="py-3 pr-4">Min</th>
                <th className="py-3 pr-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {BASE_STRATEGIES.map((s) => (
                <OpportunityRow key={s.key} strat={s} />
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <EnterStrategyModal
        strategy={selectedStrategy}
        open={enterOpen}
        onOpenChange={setEnterOpen}
      />
    </>
  );
};

export default OpportunitiesView;
