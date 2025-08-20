import { ConnectWalletButton, useAgoric } from "@agoric/react-components";
import { useEffect } from "react";
import { Button } from "./ui/button";

const WalletConnection = () => {
  const { purses } = useAgoric();

  useEffect(() => {
    if (purses) {
      console.debug("Purse Balances:", purses);
    }
  }, [purses]);

  return (
    <Button variant="secondary" asChild>
      <ConnectWalletButton />
    </Button>
  );
};

export default WalletConnection;
