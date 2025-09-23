import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, ArrowRight, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatApy } from '@/lib/utils';
import { useApy } from '@/hooks/useStrategyMetrics';
import { protocolIcons } from '@/constants/icons';
import type { SelectedStrategy } from '@/types/portfolio';
import type { StrategyKey } from '@/constants/strategies';
import Icon from '@/components/ui/icon';

interface EditPortfolioCongratulationsProps {
  selectedStrategies: SelectedStrategy[];
}

// Component for displaying APY with loading state
const ApyDisplay: React.FC<{ strategyKey: StrategyKey }> = ({
  strategyKey,
}) => {
  const { data: apy, isLoading } = useApy(strategyKey);

  if (isLoading) {
    return <span className="text-slate-400">Loading...</span>;
  }

  return <span className="text-green-400">{formatApy(apy)}</span>;
};

const EditPortfolioCongratulations: React.FC<
  EditPortfolioCongratulationsProps
> = ({ selectedStrategies }) => {
  const navigate = useNavigate();

  const totalStrategies = selectedStrategies.length;
  const averageApy =
    selectedStrategies.length > 0
      ? (selectedStrategies.reduce((sum, s) => sum + s.allocation / 100, 0) /
          selectedStrategies.length) *
        100
      : 0;

  const handleViewPortfolio = () => {
    navigate('/dashboard');
  };

  const handleExploreOpportunities = () => {
    navigate('/discover');
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Card className="w-full max-w-2xl">
        <CardContent className="p-8 text-center">
          {/* Success Icon and Animation */}
          <div className="mb-8">
            <div className="w-20 h-20 bg-green-gains/20 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <CheckCircle className="w-12 h-12 text-green-400" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Portfolio Updated Successfully! 🎉
            </h1>
            <p className="text-sublabel text-lg">
              Your portfolio allocation has been rebalanced according to your
              preferences
            </p>
          </div>

          {/* Portfolio Summary Stats */}
          <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 border border-green-500/30 rounded-lg p-6 mb-8">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-center mb-2">
                  <Icon name="coin-stack" size={24} color="white" />
                </div>
                <p className="text-sm text-slate-400 mb-1">Active Strategies</p>
                <p className="text-3xl font-bold text-white">
                  {totalStrategies}
                </p>
              </div>
              <div>
                <div className="flex items-center justify-center mb-2">
                  <TrendingUp className="w-6 h-6 text-green-400" />
                </div>
                <p className="text-sm text-slate-400 mb-1">Portfolio Balance</p>
                <p className="text-3xl font-bold text-green-400">100%</p>
              </div>
            </div>
          </div>

          {/* Updated Portfolio Breakdown */}
          <div className="mb-8">
            <h3 className="text-lg font-medium text-white mb-4">
              Your Updated Portfolio
            </h3>
            <div className="bg-slate-900/50 rounded-lg p-4">
              <div className="space-y-3">
                {selectedStrategies.map(strategy => (
                  <div
                    key={strategy.strategy.key}
                    className="flex items-center justify-between p-3 bg-slate-800/50 rounded-md"
                  >
                    <div className="flex items-center space-x-3">
                      {protocolIcons[strategy.strategy.protocol] ? (
                        <img
                          src={protocolIcons[strategy.strategy.protocol]}
                          alt={strategy.strategy.protocol}
                          className="w-8 h-8 object-contain"
                        />
                      ) : (
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                          <span className="text-white font-semibold text-sm">
                            {strategy.strategy.protocol.charAt(0)}
                          </span>
                        </div>
                      )}
                      <div className="text-left">
                        <div className="flex items-center space-x-2">
                          <span className="text-white font-medium">
                            {strategy.strategy.protocol}{' '}
                            {strategy.strategy.name}
                          </span>
                          <Badge
                            variant="secondary"
                            className="bg-slate-700 text-slate-300"
                          >
                            <ApyDisplay strategyKey={strategy.strategy.key} />
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-400">
                          {strategy.strategy.chain}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-white">
                        {strategy.allocation.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* What's Next */}
          <div className="mb-8">
            <h3 className="text-lg font-medium text-white mb-4">
              What's Next?
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Icon name="dashboard-line" size={20} color="white" />
                  <h4 className="font-medium text-white">
                    Monitor Performance
                  </h4>
                </div>
                <p className="text-sm text-slate-400">
                  Track your portfolio's performance and yield generation in
                  your dashboard
                </p>
              </div>
              <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Icon name="search-line" size={20} color="white" />
                  <h4 className="font-medium text-white">Discover More</h4>
                </div>
                <p className="text-sm text-slate-400">
                  Explore additional yield opportunities to further optimize
                  your portfolio
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            <Button
              onClick={handleViewPortfolio}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              View My Portfolio
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              onClick={handleExploreOpportunities}
              variant="secondary"
              className="w-full"
            >
              Explore More Opportunities
            </Button>
          </div>

          {/* Footer Message */}
          <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <div className="flex items-start space-x-3">
              <Icon
                name="information-line"
                size={20}
                color="rgb(96 165 250)"
                className="mt-0.5 flex-shrink-0"
              />
              <div className="text-sm text-slate-300 text-left leading-relaxed">
                <p className="mb-2">
                  <strong>Your portfolio is now being actively managed!</strong>
                </p>
                <p>
                  The YMAX protocol will automatically handle the complex
                  operations required to maintain your desired allocation across
                  different yield opportunities. Monitor your performance
                  regularly and adjust your strategy as market conditions
                  change.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EditPortfolioCongratulations;
