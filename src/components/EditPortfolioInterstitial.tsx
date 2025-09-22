import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useAgoric } from '@agoric/react-components';
import { AgoricChainStoragePathKind as Kind } from '@agoric/rpc';
import { usePortfolioStore } from '@/store';
import { useToast } from '@/hooks/use-toast';
import type { SelectedStrategy } from '@/types/portfolio';
import { usePurse } from '@/hooks/usePurse';

interface EditPortfolioInterstitialProps {
  selectedStrategies: SelectedStrategy[];
  onComplete: () => void;
}

type ProcessStep =
  | 'preparing'
  | 'submitting'
  | 'processing'
  | 'completed'
  | 'error';

const EditPortfolioInterstitial: React.FC<EditPortfolioInterstitialProps> = ({
  selectedStrategies,
  onComplete,
}) => {
  const { walletConnection, chainStorageWatcher: watcher } = useAgoric();
  const { toast } = useToast();
  const { data } = usePortfolioStore();
  const usdcPurse = usePurse('usdc');
  const [currentStep, setCurrentStep] = useState<ProcessStep>('preparing');
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Preparing rebalance...');
  const [errorMessage, setErrorMessage] = useState('');

  const steps = [
    { id: 'preparing', label: 'Preparing rebalance', duration: 2000 },
    { id: 'submitting', label: 'Submitting to blockchain', duration: 3000 },
    { id: 'processing', label: 'Processing rebalance', duration: 5000 },
    { id: 'completed', label: 'Portfolio updated!', duration: 0 },
  ];

  const getCurrentStepIndex = () => {
    return steps.findIndex(step => step.id === currentStep);
  };

  const getStepIcon = (stepId: string) => {
    const stepIndex = steps.findIndex(step => step.id === stepId);
    const currentIndex = getCurrentStepIndex();

    if (currentStep === 'error') {
      return <AlertCircle className="w-5 h-5 text-red-400" />;
    }

    if (stepIndex < currentIndex || currentStep === 'completed') {
      return <CheckCircle className="w-5 h-5 text-green-400" />;
    }

    if (
      stepIndex === currentIndex &&
      !['completed', 'error'].includes(currentStep)
    ) {
      return (
        <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
      );
    }

    return <Clock className="w-5 h-5 text-slate-400" />;
  };

  // Execute the portfolio rebalance
  useEffect(() => {
    if (!walletConnection || !data?.portfolioOfferId) {
      setCurrentStep('error');
      setErrorMessage('Wallet not connected or portfolio not found');
      return;
    }

    let currentTimeout: NodeJS.Timeout;

    const executeRebalance = async () => {
      try {
        // Step 1: Preparing
        setCurrentStep('preparing');
        setStatusMessage('Preparing rebalance transaction...');
        setProgress(10);

        await new Promise(resolve => {
          currentTimeout = setTimeout(resolve, 2000);
        });

        // Step 2: Submitting
        setCurrentStep('submitting');
        setStatusMessage('Submitting transaction to blockchain...');
        setProgress(30);

        const targetAllocation: Record<string, bigint> = {};
        for (const selected of selectedStrategies) {
          targetAllocation[selected.strategy.key] = BigInt(selected.allocation);
        }

        const args = {
          targetAllocation,
          flow: [],
        };

        const offerId = Date.now();

        const offerSpec = {
          source: 'continuing',
          invitationMakerName: 'Rebalance',
          previousOffer: data.portfolioOfferId,
        };

        const offerPromise = new Promise<void>((resolve, reject) => {
          const proposal = {
            give: {},
            want: {},
            exit: { onDemand: null },
          };

          walletConnection.makeOffer(
            offerSpec,
            proposal,
            args,
            (update: any) => {
              if (update.status === 'error' || update.status === 'rejected') {
                const errorMessage =
                  update.data?.message ||
                  update.data?.error ||
                  update.data ||
                  'Transaction failed';
                reject(new Error(errorMessage));
              } else if (update.status === 'accepted') {
                resolve();
              }
            },
            offerId,
          );
        });

        setProgress(50);
        setCurrentStep('processing');
        setStatusMessage('Processing portfolio rebalance...');

        await offerPromise;

        setProgress(90);
        await new Promise(resolve => {
          currentTimeout = setTimeout(resolve, 2000);
        });

        setCurrentStep('completed');
        setStatusMessage('Portfolio successfully rebalanced!');
        setProgress(100);

        currentTimeout = setTimeout(() => {
          onComplete();
        }, 2000);

        toast({
          title: 'Portfolio Updated',
          description: 'Your portfolio has been successfully rebalanced.',
          variant: 'success',
        });
      } catch (error) {
        console.error('Rebalance failed:', error);

        const errorMessage =
          error instanceof Error ? error.message : String(error);
        setCurrentStep('error');
        setErrorMessage(errorMessage);
        setStatusMessage('Portfolio rebalance failed');

        toast({
          title: 'Rebalance Failed',
          description: errorMessage,
          variant: 'destructive',
        });
      }
    };

    executeRebalance();

    return () => {
      if (currentTimeout) {
        clearTimeout(currentTimeout);
      }
    };
  }, [
    walletConnection,
    data?.portfolioOfferId,
    selectedStrategies,
    watcher,
    onComplete,
    toast,
  ]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Card className="w-full max-w-2xl">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-medium font-heading text-white mb-2">
              {currentStep === 'error'
                ? 'Portfolio Update Failed'
                : 'Updating Portfolio'}
            </h1>
            <p className="text-sublabel">
              {currentStep === 'error'
                ? 'There was an error updating your portfolio'
                : 'Please wait while we process your portfolio changes'}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-400">Progress</span>
              <span className="text-sm text-white">{progress}%</span>
            </div>
            <Progress
              value={progress}
              className="h-2"
              // Override progress bar color based on state
              style={{
                backgroundColor:
                  currentStep === 'error' ? 'rgb(239 68 68 / 0.2)' : undefined,
              }}
            />
          </div>

          {/* Current Status */}
          <div className="text-center mb-8">
            <p
              className={`text-lg font-medium ${
                currentStep === 'error'
                  ? 'text-red-400'
                  : currentStep === 'completed'
                    ? 'text-green-400'
                    : 'text-white'
              }`}
            >
              {statusMessage}
            </p>
            {errorMessage && (
              <p className="text-sm text-red-400 mt-2">{errorMessage}</p>
            )}
          </div>

          {/* Steps */}
          <div className="space-y-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center space-x-4">
                {getStepIcon(step.id)}
                <div className="flex-1">
                  <p
                    className={`font-medium ${
                      currentStep === step.id && currentStep !== 'completed'
                        ? 'text-white'
                        : getCurrentStepIndex() > index ||
                            currentStep === 'completed'
                          ? 'text-green-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Portfolio Summary */}
          <div className="mt-8 pt-6 border-t border-slate-700">
            <h3 className="text-lg font-medium text-white mb-4">
              Portfolio Summary
            </h3>
            <div className="bg-slate-900/50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-slate-400 mb-1">
                    Total Strategies
                  </p>
                  <p className="text-lg font-semibold text-white">
                    {selectedStrategies.length}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400 mb-1">
                    Total Allocation
                  </p>
                  <p className="text-lg font-semibold text-green-400">
                    {selectedStrategies
                      .reduce((sum, s) => sum + s.allocation, 0)
                      .toFixed(1)}
                    %
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {selectedStrategies.map(strategy => (
                  <div
                    key={strategy.strategy.key}
                    className="flex justify-between items-center text-sm"
                  >
                    <span className="text-slate-300">
                      {strategy.strategy.protocol} {strategy.strategy.name}
                    </span>
                    <span className="text-white font-medium">
                      {strategy.allocation.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Error Actions */}
          {currentStep === 'error' && (
            <div className="mt-6 flex justify-center">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium transition-colors"
              >
                Try Again
              </button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EditPortfolioInterstitial;
