import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Icon from '@/components/ui/icon';
import { Play } from 'lucide-react';
import { useInstruments } from '@/hooks/useInstruments';
import ProtocolIcon from './shared/ProtocolIcon';
import NetworkDisplay from './shared/NetworkDisplay';
import { capitalize } from '@/lib/utils';

interface WelcomeProps {
  onGetStarted: () => void;
}

const Welcome: React.FC<WelcomeProps> = ({ onGetStarted }) => {
  const { instruments, apyById, isLoading } = useInstruments();

  // Get top 5 instruments by APY for the opportunities list
  const topOpportunities = React.useMemo(() => {
    return [...instruments]
      .sort((a, b) => (apyById[b.id] || 0) - (apyById[a.id] || 0))
      .slice(0, 5);
  }, [instruments, apyById]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-6xl flex flex-row justify-between items-start">
        {/* Left Column - Hero Content */}
        <div className="flex flex-col justify-center items-center space-y-6 max-w-xl">
          {/* Logo */}
          <div className="w-12 h-12">
            <Icon name="ymax" size={48} preserveColors />
          </div>

          {/* Hero Text */}
          <div className="space-y-2 mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-heading text-white leading-tight">
              Welcome to Ymax
            </h1>
            <p className="text-lg text-sublabel font-label">
              Your DeFi Command Center
            </p>
          </div>

          {/* Features */}
          <div className="space-y-5">
            {/* Feature 1 */}
            <div className="flex items-start gap-3">
              <img src="/ui-icons/check.svg" className="h-6 w-6" />
              <div>
                <h3 className="text-base font-semibold text-white mb-1">
                  One Signature for All Your Positions
                </h3>
                <p className="text-sm text-sublabel leading-relaxed">
                  Ymax's OneSig technology allows you to add, change, or exit
                  positions across any number of networks or protocols without
                  an endless stream of approvals
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex items-start gap-3">
              <img src="/ui-icons/check.svg" className="h-6 w-6" />
              <div>
                <h3 className="text-base font-semibold text-white mb-1">
                  Stay in Control
                </h3>
                <p className="text-sm text-sublabel leading-relaxed">
                  Stay in control of your entire DeFi portfolio with clarity and
                  confidence from a secure, unified command center where every
                  position is transparent and every action is yours.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex items-start gap-3">
              <img src="/ui-icons/check.svg" className="h-6 w-6" />
              <div>
                <h3 className="text-base font-semibold text-white mb-1">
                  Intelligent Discovery & Portfolio Optimization
                </h3>
                <p className="text-sm text-sublabel leading-relaxed">
                  Build and maintain a portfolio that matches your goals without
                  drowning in research. Max helps you intelligently discover new
                  opportunities and optimize your existing positions when yields
                  or conditions change.
                </p>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full">
            <Button
              size="lg"
              className="h-12 text-base w-full rounded-button"
              onClick={onGetStarted}
            >
              Get Started
            </Button>
          </div>
        </div>

        <div className="w-px self-stretch bg-divider" />

        {/* Right Column - Opportunities Card */}
        <div className="flex items-center flex-1">
          <Card className="w-full">
            <div className="p-5 space-y-4">
              <div>
                <h2 className="text-xl font-heading text-white mb-1">
                  Top DeFi Opportunities on Ymax
                </h2>
                <p className="text-sm text-sublabel">
                  Browse from more than 1000 opportunities.
                </p>
              </div>

              {/* Opportunities List */}
              <div className="space-y-2">
                {isLoading
                  ? // Loading state
                    Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-transparent animate-pulse min-h-[72px]"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0" />
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-center gap-2">
                              <div className="h-3.5 bg-white/10 rounded w-20" />
                              <div className="h-3 bg-white/10 rounded w-16" />
                            </div>
                            <div className="h-3 bg-white/10 rounded w-24" />
                          </div>
                        </div>
                        <div className="h-4 bg-white/10 rounded w-12 ml-4 flex-shrink-0" />
                      </div>
                    ))
                  : topOpportunities.map(instrument => (
                      <div
                        key={instrument.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <ProtocolIcon
                            protocolId={instrument.protocol?.id || ''}
                            protocolName={instrument.protocol?.name || ''}
                            height={8}
                            width={8}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-white font-semibold text-sm truncate">
                                {capitalize(instrument.protocol?.name || '')}
                              </span>
                              <span className="text-divider">|</span>
                              <div className="text-xs text-sublabel truncate">
                                {instrument.asset?.symbol || instrument.id}
                              </div>
                            </div>
                            <NetworkDisplay
                              chainId={instrument.network?.id || ''}
                              chainName={instrument.network?.name || ''}
                              className="text-white"
                              height={4}
                              width={4}
                            />
                          </div>
                        </div>
                        <div className="text-base font-bold ml-4 flex-shrink-0 text-badge-apy-text">
                          {apyById[instrument.id]
                            ? `${(apyById[instrument.id] * 100).toFixed(1)}%`
                            : '—'}
                        </div>
                      </div>
                    ))}
              </div>

              {/* Video CTA at bottom */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-10 w-10 rounded-full flex-shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                </Button>
                <div>
                  <h3 className="text-white font-semibold text-sm mb-0.5">
                    Watch Introduction Video
                  </h3>
                  <p className="text-xs text-sublabel">
                    Quickly learn how to use Ymax
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </Card>
    </div>
  );
};

export default Welcome;
