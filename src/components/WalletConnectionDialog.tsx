import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import Icon from '@/components/ui/icon';
import { Loader2 } from 'lucide-react';
import { useWalletDialog } from '@/hooks/useWalletDialog';

export const WalletConnectionDialog: React.FC = () => {
  const {
    isOpen,
    closeDialog,
    isKeplrInstalled,
    handleKeplrConnect,
    isConnecting,
  } = useWalletDialog();

  return (
    <Dialog open={isOpen} onOpenChange={closeDialog}>
      <DialogContent className="sm:max-w-md bg-page-bg">
        <DialogHeader className="space-y-2">
          <div className="flex justify-center mb-3">
            <Icon name="ymax" size={44} preserveColors={true} />
          </div>
          <DialogTitle className="text-3xl font-heading font-normal text-white text-center">
            Connect wallet
          </DialogTitle>
          <DialogDescription className="text-sm text-center text-table-text">
            By connecting your wallet, you agree to our{' '}
            <a
              href="#"
              className="text-textActivated underline hover:opacity-80"
            >
              Terms of Service
            </a>{' '}
            and our{' '}
            <a
              href="#"
              className="text-textActivated underline hover:opacity-80"
            >
              Privacy Policy
            </a>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2">
          <Button
            onClick={handleKeplrConnect}
            disabled={!isKeplrInstalled || isConnecting}
            className={`w-full flex items-center justify-between px-4 py-6 text-md ${
              !isKeplrInstalled || isConnecting
                ? 'cursor-not-allowed opacity-60 hover:bg-transparent'
                : ''
            }`}
            variant="nav"
          >
            <div className="flex items-center space-x-3">
              <img src="/ui-icons/keplr.svg" alt="Keplr" className="w-6 h-6" />
              <span>Keplr</span>
            </div>
            {isConnecting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-textActivated" />
                <span className="text-xs text-textActivated font-label">
                  CONNECTING...
                </span>
              </div>
            ) : isKeplrInstalled === null ? (
              <span className="text-xs text-label font-label">CHECKING...</span>
            ) : isKeplrInstalled ? (
              <span className="text-xs text-textActivated bg-textActivated/10 px-2 py-1 rounded-md font-label">
                INSTALLED
              </span>
            ) : (
              <span className="text-xs text-label font-label">
                NOT INSTALLED
              </span>
            )}
          </Button>
        </div>

        <div className="text-center mt-2">
          <a
            href="https://www.keplr.app/get"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-textOnActionInvert underline hover:opacity-80 transition-opacity"
          >
            I don't have a wallet.
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
};
