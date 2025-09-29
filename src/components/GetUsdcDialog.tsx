import React from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { useGetUsdcDialog } from '@/stores/useGetUsdcDialog';
import { useWalletManager } from '@/hooks/useWalletManager';
import { useToast } from '@/hooks/use-toast';

// Lazy-load the Skip widget so it only downloads when needed
const SkipWidget = React.lazy(() =>
  import('@skip-go/widget').then(m => ({ default: m.Widget })),
);

export const GetUsdcDialog: React.FC = () => {
  const { isOpen, closeDialog } = useGetUsdcDialog();
  const { address } = useWalletManager();
  const { toast } = useToast();

  // Helper: handle successful Skip transaction
  const handleTransactionComplete = React.useCallback(
    (
      params: { explorerLink?: string; destinationAddress?: string } & Record<
        string,
        unknown
      >,
    ) => {
      const { explorerLink, destinationAddress } = params;
      // Close the dialog when the transaction completes successfully
      closeDialog();
      // Show a success toast; include a link if provided by Skip
      toast({
        title: 'Transfer Completed',
        description: (
          <>
            {destinationAddress ? (
              <>
                To{' '}
                <code className="px-1">
                  {destinationAddress.length > 12
                    ? `${destinationAddress.slice(0, 6)}…${destinationAddress.slice(-4)}`
                    : destinationAddress}
                </code>
                .{' '}
              </>
            ) : null}
            {explorerLink ? (
              <a
                href={explorerLink}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Explorer
              </a>
            ) : null}
          </>
        ),
        variant: 'success',
      });
    },
    [closeDialog, toast],
  );

  return (
    <Dialog open={isOpen} onOpenChange={closeDialog} modal={false}>
      <DialogContent className="max-w-[520px] p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-700">
          <h3 className="text-white font-medium">Get USDC</h3>
          <p className="text-slate-400 text-sm">Bridge or swap into USDC.</p>
        </div>
        <div className="p-2">
          {/* Render only when modal open to avoid SSR issues */}
          {isOpen && (
            <div className="w-full max-w-[500px] mx-auto">
              <React.Suspense
                fallback={
                  <div className="h-[560px] flex items-center justify-center">
                    <Loader2
                      className="h-6 w-6 animate-spin text-slate-400"
                      aria-label="Loading"
                    />
                  </div>
                }
              >
                <SkipWidget
                  modalZIndex={60}
                  onTransactionComplete={handleTransactionComplete}
                  theme={{
                    brandColor: '#73F9C4', // Your button-default color
                    borderRadius: {
                      main: '16px', // Your card radius
                      selectionButton: '12px', // Your button radius
                      ghostButton: '12px',
                      modalContainer: '16px',
                      rowItem: '8px',
                    },
                    primary: {
                      background: {
                        normal: '#011217', // Your card-bg color
                      },
                      text: {
                        normal: '#FFFFFF', // White text
                        lowContrast: '#B4B4B4', // Your label color
                        ultraLowContrast: 'hsl(0, 0%, 71%)', // Your sublabel color
                      },
                      ghostButtonHover: 'rgba(255, 255, 255, 0.05)', // Your nav-button-bg
                    },
                    secondary: {
                      background: {
                        normal: '#051D24', // Your page-bg color
                        transparent: 'rgba(0, 0, 0, 0.24)', // Your header bg
                        hover: 'rgba(255, 255, 255, 0.1)',
                      },
                    },
                    success: {
                      text: '#73F9C4', // Your button-default color for success
                      background: 'rgba(115, 249, 196, 0.1)',
                    },
                    warning: {
                      background: 'rgba(255, 183, 80, 0.1)',
                      text: '#FFB750',
                    },
                    error: {
                      background: 'rgba(239, 68, 68, 0.1)',
                      text: '#EF4444',
                    },
                  }}
                  defaultRoute={{
                    // leave src flexible; users pick where funds are
                    destChainId: 'agoric-3',
                    // Default to USDC on Agoric (IBC denom from Noble)
                    destAssetDenom:
                      'ibc/FE98AAD68F02F03565E9FA39A5E627946699B2B07115889ED812D8BA639576A9',
                  }}
                  routeConfig={{ goFast: true }}
                  filter={{
                    destination: {
                      'agoric-3': [
                        'ibc/FE98AAD68F02F03565E9FA39A5E627946699B2B07115889ED812D8BA639576A9',
                      ],
                    },
                  }}
                  // If we have a connected Agoric address, use it for destination
                  connectedAddresses={
                    address ? { 'agoric-3': address } : undefined
                  }
                />
              </React.Suspense>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
