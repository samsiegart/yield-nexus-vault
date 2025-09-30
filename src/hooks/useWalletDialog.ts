import { useState, useEffect } from 'react';
import { useWalletDialogStore } from '@/store/walletDialog';
import { useWalletManager } from '@/hooks/useWalletManager';
import { useToast } from '@/hooks/use-toast';
import { getKeplr } from '@/utils/keplr';

export const useWalletDialog = () => {
  const { isOpen, openDialog, closeDialog } = useWalletDialogStore();
  const { connectWallet } = useWalletManager();
  const { toast } = useToast();
  const [isKeplrInstalled, setIsKeplrInstalled] = useState<boolean | null>(
    null,
  );
  const [isConnecting, setIsConnecting] = useState(false);

  // Check Keplr installation on mount
  useEffect(() => {
    const checkKeplrInstallation = async () => {
      try {
        const keplr = await getKeplr();
        setIsKeplrInstalled(!!keplr);
      } catch (error) {
        console.error('Error checking Keplr installation:', error);
        setIsKeplrInstalled(false);
      }
    };

    checkKeplrInstallation();
  }, []);

  const handleKeplrConnect = async () => {
    if (!isKeplrInstalled) {
      toast({
        title: 'Keplr not installed',
        description: 'Please install the Keplr browser extension',
        variant: 'destructive',
      });
      return;
    }

    setIsConnecting(true);
    try {
      await connectWallet();
      closeDialog();
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      toast({
        title: 'Connection failed',
        description: 'Failed to connect to Keplr wallet',
        variant: 'destructive',
      });
    } finally {
      setIsConnecting(false);
    }
  };

  return {
    isOpen,
    openDialog,
    closeDialog,
    isKeplrInstalled,
    handleKeplrConnect,
    isConnecting,
  };
};
