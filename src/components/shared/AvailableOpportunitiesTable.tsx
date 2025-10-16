import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { BaseStrategy } from '@/types/portfolio';
import Icon from '@/components/ui/icon';
import ApyDisplay from '@/components/shared/ApyDisplay';
import TvlDisplay from '@/components/shared/TvlDisplay';
import ProtocolDisplay from '@/components/shared/ProtocolDisplay';
import NetworkDisplay from '@/components/shared/NetworkDisplay';
import { useInstruments } from '@/hooks/useInstruments';
import { LoadingState, ErrorState } from '@/components/shared/DataState';
import { getChainName } from '@/constants/caipChains';
import { ChevronUp, ChevronDown } from 'lucide-react';

interface AvailableOpportunitiesTableProps {
  selectedStrategyKeys: string[];
  onAddStrategy: (strategy: BaseStrategy) => void;
  onRemoveStrategy?: (strategy: BaseStrategy) => void;
}

type SortColumn = 'protocol' | 'pool' | 'chain' | 'apy' | 'tvl';
type SortDirection = 'asc' | 'desc';

const AvailableOpportunitiesTable: React.FC<
  AvailableOpportunitiesTableProps
> = ({ selectedStrategyKeys, onAddStrategy, onRemoveStrategy }) => {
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
    const mapped = rawInstruments.map(instrument => ({
      key: instrument.id,
      protocolId: instrument.protocol?.id ?? instrument.id,
      protocolName:
        instrument.protocol?.name ?? instrument.protocol?.id ?? instrument.id,
      name: instrument.id,
      chain: instrument.caipChainId,
      chainLabel: getChainName(instrument.caipChainId),
      apy: apyById[instrument.id] ?? 0,
      tvl: instrument.tvl ?? 0,
    }));

    // Sort the instruments
    const sorted = [...mapped].sort((a, b) => {
      let comparison = 0;

      switch (sortColumn) {
        case 'protocol':
          comparison = a.protocolName.localeCompare(b.protocolName);
          break;
        case 'pool':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'chain':
          comparison = a.chainLabel.localeCompare(b.chainLabel);
          break;
        case 'apy':
          comparison = a.apy - b.apy;
          break;
        case 'tvl':
          comparison = a.tvl - b.tvl;
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [rawInstruments, apyById, sortColumn, sortDirection]);

  const isStrategySelected = (strategy: BaseStrategy) => {
    return selectedStrategyKeys.includes(strategy.key);
  };

  if (instrumentsLoading) {
    return (
      <LoadingState
        title="Loading opportunities..."
        message="Please wait while we fetch available strategies"
      />
    );
  }

  if (instrumentsError) {
    return (
      <ErrorState
        title="Unable to load opportunities"
        message={
          instrumentsErrorData instanceof Error
            ? instrumentsErrorData.message
            : 'Please try again later.'
        }
      />
    );
  }

  if (instruments.length === 0) {
    return (
      <div className="text-center py-6 text-sublabel text-sm">
        No opportunities available right now. Please check back later.
      </div>
    );
  }

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sortColumn !== column) return null;
    return sortDirection === 'asc' ? (
      <ChevronUp className="inline-block w-4 h-4 ml-1" />
    ) : (
      <ChevronDown className="inline-block w-4 h-4 ml-1" />
    );
  };

  return (
    <div className="overflow-x-auto">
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
            <TableHead className="w-60">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {instruments.map(strategy => (
            <TableRow
              key={strategy.key}
              selected={isStrategySelected(strategy)}
            >
              <TableCell>
                <ProtocolDisplay
                  protocolId={strategy.protocolId}
                  protocolName={strategy.protocolName}
                />
              </TableCell>
              <TableCell>{strategy.name}</TableCell>
              <TableCell>
                <NetworkDisplay
                  chainId={strategy.chain}
                  chainName={strategy.chainLabel || strategy.chain}
                />
              </TableCell>
              <TableCell className="font-semibold">
                <ApyDisplay strategyKey={strategy.key} />
              </TableCell>
              <TableCell>
                <TvlDisplay strategyKey={strategy.key} />
              </TableCell>
              <TableCell className="w-60">
                {isStrategySelected(strategy) ? (
                  onRemoveStrategy ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => onRemoveStrategy(strategy)}
                      key={`${strategy.key}-remove`}
                    >
                      <Icon name="delete-bin-7-line" size={16} />
                      Remove
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="bg-slate-600 text-slate-300 cursor-not-allowed border-0"
                      disabled
                      key={`${strategy.key}-added`}
                    >
                      Added
                    </Button>
                  )
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onAddStrategy(strategy)}
                    key={`${strategy.key}-add`}
                  >
                    Add
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default AvailableOpportunitiesTable;
