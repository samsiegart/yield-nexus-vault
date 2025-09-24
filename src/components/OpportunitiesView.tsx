import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import EnterStrategyModal from '@/components/EnterStrategyModal';
import { formatApy, formatUsdCompact } from '@/lib/utils';
import type { BaseStrategy } from '@/types/portfolio';
import { chainIcons, protocolIcons } from '@/constants/icons';
import { useApy } from '@/hooks/useStrategyMetrics';
import { useInstruments } from '@/hooks/useInstruments';
import { type InstrumentsResponseDataItem } from '@/services/yds/schemas';

const OpportunitiesView: React.FC = () => {
  const [enterOpen, setEnterOpen] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<BaseStrategy | null>(
    null,
  );
  const { instruments } = useInstruments();
  const OpportunityRow: React.FC<{ strat: InstrumentsResponseDataItem }> = ({
    strat,
  }) => {
    const { data: apy, isLoading: apyLoading } = useApy(strat.id);
    const tvl = 0;

    return (
      <TableRow>
        <TableCell>
          <div className="flex items-center space-x-2">
            {protocolIcons[strat.protocol.id] ? (
              <img
                src={protocolIcons[strat.protocol.id]}
                alt={strat.protocol.name}
                className="w-5 h-5"
              />
            ) : null}
            <span>{strat.protocol.name}</span>
          </div>
        </TableCell>
        <TableCell>{strat.id}</TableCell>
        <TableCell>
          <div className="flex items-center space-x-2">
            {chainIcons[strat.network.id] && (
              <img
                src={chainIcons[strat.network.id]}
                alt={strat.network.name}
                className="w-5 h-5"
              />
            )}
            <span>{strat.network.name}</span>
          </div>
        </TableCell>
        <TableCell className="font-semibold">
          {apyLoading ? 'Loading...' : formatApy(apy)}
        </TableCell>
        <TableCell>{formatUsdCompact(tvl)}</TableCell>
        {/* TODO: add min deposit */}
        <TableCell>0</TableCell>
        <TableCell>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSelectedStrategy({
                key: strat.id,
                name: strat.id,
                chain: strat.network.id,
                protocol: strat.protocol.id,
              });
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
              {instruments.map(s => (
                <OpportunityRow key={s.id} strat={s} />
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
