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
import { useApy } from '@/hooks/useStrategyMetrics';
import { useInstruments } from '@/hooks/useInstruments';
import { LoadingState, ErrorState } from '@/components/shared/DataState';
import { type InstrumentsResponseDataItem } from '@/services/yds/mainnet/schemas';
import ProtocolDisplay from '@/components/shared/ProtocolDisplay';
import NetworkDisplay from '@/components/shared/NetworkDisplay';

const OpportunitiesView: React.FC = () => {
  const [enterOpen, setEnterOpen] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<BaseStrategy | null>(
    null,
  );
  const {
    instruments,
    isLoading: instrumentsLoading,
    isError: instrumentsError,
    error: instrumentsErrorData,
  } = useInstruments();
  const OpportunityRow: React.FC<{ strat: InstrumentsResponseDataItem }> = ({
    strat,
  }) => {
    const { data: apy, isLoading: apyLoading } = useApy(strat.id);
    const tvl = 0;

    return (
      <TableRow>
        <TableCell>
          <ProtocolDisplay
            protocolId={strat.protocol.id}
            protocolName={strat.protocol.name}
          />
        </TableCell>
        <TableCell>{strat.id}</TableCell>
        <TableCell>
          <NetworkDisplay
            chainId={strat.network.id}
            chainName={strat.network.name}
          />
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
                protocolId: strat.protocol.id,
                protocolName: strat.protocol.name,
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
          {instrumentsLoading ? (
            <LoadingState
              title="Loading opportunities..."
              message="Please wait while we fetch available strategies"
            />
          ) : instrumentsError ? (
            <ErrorState
              title="Unable to load opportunities"
              message={
                instrumentsErrorData instanceof Error
                  ? instrumentsErrorData.message
                  : 'Please try again later.'
              }
            />
          ) : instruments.length === 0 ? (
            <div className="text-center py-6 text-sublabel text-sm">
              No opportunities available right now. Please check back later.
            </div>
          ) : (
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
          )}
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
