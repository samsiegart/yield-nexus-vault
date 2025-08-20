import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
      <TableRow>
        <TableCell>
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
        </TableCell>
        <TableCell>{strat.name}</TableCell>
        <TableCell>
          <div className="flex items-center space-x-2">
            {chainIcons[strat.chain] && (
              <img src={chainIcons[strat.chain]} alt="c" className="w-5 h-5" />
            )}
            <span>{strat.chain}</span>
          </div>
        </TableCell>
        <TableCell className="font-semibold">
          {apyLoading ? "Loading..." : formatApy(apy)}
        </TableCell>
        <TableCell>
          {tvlLoading ? "Loading..." : formatUsdCompact(tvl)}
        </TableCell>
        {/* TODO: add min deposit */}
        <TableCell>0</TableCell>
        <TableCell>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSelectedStrategy(strat);
              setEnterOpen(true);
            }}
          >
            Enter
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-white">
            All Available Opportunities
          </CardTitle>
          <CardDescription className="text-slate-400">
            Compare and sort available yield opportunities
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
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
              {BASE_STRATEGIES.map((s) => (
                <OpportunityRow key={s.key} strat={s} />
              ))}
            </TableBody>
          </Table>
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
