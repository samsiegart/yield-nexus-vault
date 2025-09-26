import React from 'react';
import Divider from '@/components/ui/divider';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import type { SelectedStrategy } from '@/types/portfolio';
import { stringifyValue } from '@agoric/web-components';
import { capitalize } from '@/lib/utils';
import NetworkDisplay from './NetworkDisplay';
import TruncatedText from './TruncatedText';
import ApyDisplay from './ApyDisplay';
import ProtocolIcon from './ProtocolIcon';
import { Badge } from '@/components/ui/badge';

interface PortfolioChangesSummaryProps {
  strategies: SelectedStrategy[];
  initialFunding: bigint;
  walletAddress?: string;
  onBack: () => void;
  onCreate: () => void;
}

function truncateAddress(addr?: string) {
  if (!addr) return '';
  if (addr.length <= 10) return addr;
  return `${addr.slice(0, 8)}…${addr.slice(-6)}`;
}

const PortfolioChangesSummary: React.FC<PortfolioChangesSummaryProps> = ({
  strategies,
  initialFunding,
  walletAddress,
  onBack,
  onCreate,
}) => {
  const formatUsd = (amount: bigint) => `$${stringifyValue(amount, 'nat', 6)}`;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-heading text-white">Portfolio Summary</h2>
        <p className="text-sublabel mt-1">
          Click Create Portfolio to start earning yield.
        </p>
      </div>

      {/* Positions */}
      <div className="space-y-3">
        <p className="text-sublabel">Positions</p>
        <div className="rounded-card">
          {strategies.map((s, idx) => {
            const amount = (initialFunding * BigInt(s.allocation)) / 100n;
            return (
              <div key={s.strategy.key} className="py-3">
                <div className="grid grid-cols-[1fr_auto_auto] gap-3 items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <ProtocolIcon
                      protocolId={s.strategy.protocol}
                      protocolName={capitalize(s.strategy.protocol)}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-white font-semibold truncate">
                          {capitalize(s.strategy.protocol)}
                        </span>
                        <Badge
                          variant="apy"
                          className="uppercase tracking-wide text-xs font-bold"
                        >
                          <ApyDisplay strategyKey={s.strategy.key} />
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sublabel text-sm mt-1">
                        <TruncatedText text={s.strategy.name} />
                        <span className="text-divider">|</span>
                        <NetworkDisplay
                          chainId={s.strategy.chain}
                          chainName={capitalize(s.strategy.chain)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end min-w-[80px]">
                    <span className="text-textActivated font-semibold">
                      {s.allocation}%
                    </span>
                    <span className="text-table-text text-sm">
                      {formatUsd(amount)}
                    </span>
                  </div>
                </div>
                {idx < strategies.length - 1 && <Divider className="mt-3" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Wallet */}
      <div className="space-y-3">
        <p className="text-sublabel">Wallet</p>
        <div className="rounded-card py-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div>
              <p className="text-white font-medium">Agoric Wallet</p>
              <p className="text-sublabel text-sm">
                {truncateAddress(walletAddress)}
              </p>
            </div>
            <ArrowRight className="mx-auto text-white/70" />
            <div>
              <p className="text-white font-medium">Ymax Portfolio</p>
              <p className="text-sublabel text-sm">coming soon</p>
            </div>
          </div>
        </div>
      </div>

      {/* Totals */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sublabel">Total Value:</span>
          <span className="text-3xl font-heading text-white">
            {formatUsd(initialFunding)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sublabel">Gas Fees:</span>
          <span className="text-textSuccess">$0 (Covered by Ymax)</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <Button
          variant="ghost"
          className="h-10 px-4 rounded-xl border border-borderCard"
          onClick={onBack}
        >
          Back
        </Button>
        <Button className="h-10 px-5 rounded-button" onClick={onCreate}>
          Create Portfolio
        </Button>
      </div>
    </div>
  );
};

export default PortfolioChangesSummary;
