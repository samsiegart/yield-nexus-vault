import React, { useMemo } from 'react';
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

interface AvailableOpportunitiesTableProps {
  selectedStrategyKeys: string[];
  onAddStrategy: (strategy: BaseStrategy) => void;
  onRemoveStrategy?: (strategy: BaseStrategy) => void;
}

const AvailableOpportunitiesTable: React.FC<
  AvailableOpportunitiesTableProps
> = ({ selectedStrategyKeys, onAddStrategy, onRemoveStrategy }) => {
  const {
    instruments: rawInstruments,
    isLoading: instrumentsLoading,
    isError: instrumentsError,
    error: instrumentsErrorData,
  } = useInstruments();
  const instruments = useMemo(
    () =>
      rawInstruments.map(instrument => ({
        key: instrument.id,
        protocolId: instrument.protocol?.id ?? instrument.id,
        protocolName:
          instrument.protocol?.name ?? instrument.protocol?.id ?? instrument.id,
        name: instrument.id,
        chain: instrument.caipChainId,
        chainLabel: getChainName(instrument.caipChainId),
      })),
    [rawInstruments],
  );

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

  return (
    <div className="overflow-x-auto">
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
              <TableCell>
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
