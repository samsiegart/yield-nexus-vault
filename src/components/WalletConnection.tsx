import { ConnectWalletButton, useAgoric } from "@agoric/react-components";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Copy, LogOut } from "lucide-react";
import { useWalletManager } from "@/hooks/useWalletManager";
import { useToast } from "@/hooks/use-toast";

const WalletConnection = () => {
  const { purses } = useAgoric();
  const { connectWallet, address, disconnect } = useWalletManager();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    if (purses) {
      console.debug("Purse Balances:", purses);
    }
  }, [purses]);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address);
      toast({
        title: "Address copied",
        description: "Wallet address copied to clipboard",
      });
    } catch (error) {
      console.error("Failed to copy address:", error);
      toast({
        title: "Copy failed",
        description: "Failed to copy address to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setIsDialogOpen(false);
    toast({
      title: "Wallet disconnected",
      description: "You have been disconnected from your wallet",
    });
  };
  const truncate = (text: string, startChars: number, endChars: number) => {
    const start = text.substring(0, startChars);
    const end = text.substring(text.length - endChars, text.length);
    return start + "..." + end;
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
            <DialogTitle>Keplr Connected</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <div className="flex-1 p-3 border border-borderCard rounded-md font-mono text-button-secondary-foreground break-all">
                  {truncate(address, 16, 16)}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopyAddress}
                  className="shrink-0"
                >
                  <Copy className="h-4 w-4" />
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
    <Button variant="nav" asChild>
      <ConnectWalletButton onClick={connectWallet} />
    </Button>
  );
};

export default WalletConnection;
