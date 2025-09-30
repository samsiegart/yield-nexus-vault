import { useAgoric } from '@agoric/react-components';
import { useEffect, useState } from 'react';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { Copy, LogOut, Check } from 'lucide-react';
import { useWalletManager } from '@/hooks/useWalletManager';
import { useToast } from '@/hooks/use-toast';
import { useWalletDialog } from '@/hooks/useWalletDialog';

const WalletConnection = () => {
  const { purses } = useAgoric();
  const { address, disconnect } = useWalletManager();
  const { toast } = useToast();
  const { openDialog } = useWalletDialog();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showCopySuccess, setShowCopySuccess] = useState(false);

  useEffect(() => {
    if (purses) {
      console.debug('Purse Balances:', purses);
    }
  }, [purses]);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address);
      // Show success checkmark
      setShowCopySuccess(true);
      setTimeout(() => setShowCopySuccess(false), 2000); // Hide after 2 seconds
    } catch (error) {
      console.error('Failed to copy address:', error);
      // Only show toast for errors
      toast({
        title: 'Copy failed',
        description: 'Failed to copy address to clipboard',
        variant: 'destructive',
      });
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setIsDialogOpen(false);
    toast({
      title: 'Wallet disconnected',
      description: 'You have been disconnected from your wallet',
    });
  };

  const truncate = (text: string, startChars: number, endChars: number) => {
    const start = text.substring(0, startChars);
    const end = text.substring(text.length - endChars, text.length);
    return start + '...' + end;
  };

  if (address) {
    return (
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="nav" className="font-mono">
            {truncate(address, 8, 7)}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex justify-center mb-3">
              <img
                src="/ui-icons/keplr.svg"
                alt="Keplr"
                className="w-14 h-14 mx-auto my-3"
              />{' '}
            </div>
            <DialogTitle className="text-3xl font-heading font-normal text-white text-center">
              Keplr Connected
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center border border-borderCard rounded-md">
                <div className="flex-1 p-3 font-mono text-button-secondary-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                  {truncate(address, 12, 12)}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopyAddress}
                  className={`shrink-0 mr-2 transition-colors duration-200 ${
                    showCopySuccess ? 'text-green-500 bg-green-500/10' : ''
                  }`}
                >
                  {showCopySuccess ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={handleDisconnect}
              className="w-full"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Disconnect
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Button variant="nav" onClick={openDialog}>
      Connect wallet
    </Button>
  );
};

export default WalletConnection;
