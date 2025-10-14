import React from 'react';
import { useNavigate } from 'react-router-dom';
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
import { formatApy, formatUsdCompact } from '@/lib/utils';
import { useApy, useTvl } from '@/hooks/useStrategyMetrics';
import { useInstruments } from '@/hooks/useInstruments';
import { LoadingState, ErrorState } from '@/components/shared/DataState';
import { type InstrumentsResponseDataItem } from '@/services/yds/mainnetYmax1/schemas';
import ProtocolDisplay from '@/components/shared/ProtocolDisplay';
import NetworkDisplay from '@/components/shared/NetworkDisplay';
import { useEditPortfolioStore } from '@/stores/useEditPortfolioStore';
import { getChainName } from '@/constants/caipChains';

const OpportunitiesView: React.FC = () => {
  const navigate = useNavigate();
  const { setPendingStrategyToAdd } = useEditPortfolioStore();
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
    const { data: tvl, isLoading: tvlLoading } = useTvl(strat.id);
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
            chainId={strat.caipChainId}
            chainName={getChainName(strat.caipChainId)}
          />
        </TableCell>
        <TableCell className="font-semibold">
          {apyLoading ? 'Loading...' : formatApy(apy)}
        </TableCell>
        <TableCell>
          {tvlLoading ? 'Loading...' : formatUsdCompact(strat.tvl)}
        </TableCell>
        <TableCell>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const strategy = {
                key: strat.id,
                name: strat.id,
                chain: strat.caipChainId,
                protocolId: strat.protocol.id,
                protocolName: strat.protocol.name,
              };
              console.debug(
                '[OpportunitiesView] Setting pending strategy:',
                strategy,
              );
              setPendingStrategyToAdd(strategy);
              navigate('/edit-portfolio');
            }}
          >
            Add
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Available Opportunities</CardTitle>
        <CardDescription>
          Compare and sort available yield opportunities
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto mt-4">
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
  );
};

export default OpportunitiesView;
