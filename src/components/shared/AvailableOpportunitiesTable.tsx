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

interface AvailableOpportunitiesTableProps {
  selectedStrategyKeys: string[];
  onAddStrategy: (strategy: BaseStrategy) => void;
  onRemoveStrategy?: (strategy: BaseStrategy) => void;
}

const AvailableOpportunitiesTable: React.FC<
  AvailableOpportunitiesTableProps
> = ({ selectedStrategyKeys, onAddStrategy, onRemoveStrategy }) => {
  const { instruments: rawInstruments } = useInstruments();
  const instruments = useMemo(
    () =>
      rawInstruments.map(instrument => ({
        key: instrument.id,
        protocol: instrument.protocol?.id ?? instrument.id,
        protocolLabel:
          instrument.protocol?.name ?? instrument.protocol?.id ?? instrument.id,
        name: instrument.id,
        chain: instrument.network?.id ?? '',
        chainLabel: instrument.network?.name ?? instrument.network?.id ?? '',
      })),
    [rawInstruments],
  );

  const isStrategySelected = (strategy: BaseStrategy) => {
    return selectedStrategyKeys.includes(strategy.key);
  };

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
                  protocolId={strategy.protocol}
                  protocolName={strategy.protocolLabel}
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
