import React, { useState, useMemo } from 'react';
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
import { useInstruments } from '@/hooks/useInstruments';
import { LoadingState, ErrorState } from '@/components/shared/DataState';
import { type InstrumentsResponseDataItem } from '@/services/yds/mainnetYmax1/schemas';
import ProtocolDisplay from '@/components/shared/ProtocolDisplay';
import NetworkDisplay from '@/components/shared/NetworkDisplay';
import { useEditPortfolioStore } from '@/stores/useEditPortfolioStore';
import { getChainName } from '@/constants/caipChains';
import { ChevronUp, ChevronDown } from 'lucide-react';

type SortColumn = 'protocol' | 'pool' | 'chain' | 'apy' | 'tvl';
type SortDirection = 'asc' | 'desc';

const OpportunitiesView: React.FC = () => {
  const navigate = useNavigate();
  const { setPendingStrategyToAdd } = useEditPortfolioStore();
  const {
    instruments: rawInstruments,
    isLoading: instrumentsLoading,
    isError: instrumentsError,
    error: instrumentsErrorData,
    apyById,
  } = useInstruments();

  const [sortColumn, setSortColumn] = useState<SortColumn>('apy');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection(column === 'apy' || column === 'tvl' ? 'desc' : 'asc');
    }
  };

  const instruments = useMemo(() => {
    const sorted = [...rawInstruments].sort((a, b) => {
      let comparison = 0;

      switch (sortColumn) {
        case 'protocol':
          comparison = (a.protocol?.name ?? a.id).localeCompare(
            b.protocol?.name ?? b.id,
          );
          break;
        case 'pool':
          comparison = a.id.localeCompare(b.id);
          break;
        case 'chain':
          comparison = getChainName(a.caipChainId).localeCompare(
            getChainName(b.caipChainId),
          );
          break;
        case 'apy':
          comparison = (apyById[a.id] ?? 0) - (apyById[b.id] ?? 0);
          break;
        case 'tvl':
          comparison = (a.tvl ?? 0) - (b.tvl ?? 0);
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [rawInstruments, sortColumn, sortDirection, apyById]);

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sortColumn !== column) return null;
    return sortDirection === 'asc' ? (
      <ChevronUp className="inline-block w-4 h-4 ml-1" />
    ) : (
      <ChevronDown className="inline-block w-4 h-4 ml-1" />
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
                <TableHead
                  className="cursor-pointer select-none hover:text-white transition-colors"
                  onClick={() => handleSort('protocol')}
                >
                  Protocol
                  <SortIcon column="protocol" />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none hover:text-white transition-colors"
                  onClick={() => handleSort('pool')}
                >
                  Pool
                  <SortIcon column="pool" />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none hover:text-white transition-colors"
                  onClick={() => handleSort('chain')}
                >
                  Chain
                  <SortIcon column="chain" />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none hover:text-white transition-colors"
                  onClick={() => handleSort('apy')}
                >
                  APY
                  <SortIcon column="apy" />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none hover:text-white transition-colors"
                  onClick={() => handleSort('tvl')}
                >
                  TVL
                  <SortIcon column="tvl" />
                </TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {instruments.map(strat => (
                <TableRow key={strat.id}>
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
                    {formatApy(apyById[strat.id])}
                  </TableCell>
                  <TableCell>{formatUsdCompact(strat.tvl)}</TableCell>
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
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default OpportunitiesView;
