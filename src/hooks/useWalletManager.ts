import { useCallback } from "react";
import { suggestChain } from "@agoric/web-components";
import { useUIStore } from "@/store/ui";
import { useWalletStore } from "@/store/wallet";

import type { OfflineSigner } from "@cosmjs/proto-signing";

declare global {
  interface Window {
    keplr?: {
      enable: (chainId: string) => Promise<void>;
      getOfflineSignerOnlyAmino: (chainId: string) => OfflineSigner;
    };
  }
}

const chains = {
  "agoric-devnet": {
    chainId: "agoricdev-25",
    restEndpoint: "https://devnet.api.agoric.net",
    rpcEndpoint: "https://devnet.rpc.agoric.net",
    networkConfigHref: "https://devnet.agoric.net/network-config",
  },
  agoric: {
    chainId: "agoric-3",
    restEndpoint: "https://main.api.agoric.net",
    rpcEndpoint: "https://main.rpc.agoric.net",
    networkConfigHref: "https://main.agoric.net/network-config",
  },
};

export const useWalletManager = () => {
  const { chainName } = useUIStore();
  const {
    address,
    offlineSigner,
    isConnecting,
    error,
    wasConnected,
    setAddress,
    setOfflineSigner,
    setIsConnecting,
    setError,
    setWasConnected,
    disconnect,
  } = useWalletStore();

  const chainId = chains[chainName].chainId;
  const restEndpoint = chains[chainName].restEndpoint;
  const rpcEndpoint = chains[chainName].rpcEndpoint;
  const networkConfigHref = chains[chainName].networkConfigHref;

  const connectWallet = useCallback(async () => {
    try {
      setIsConnecting(true);
      setError(null);

      if (!window.keplr) {
        throw new Error("Please install Keplr extension");
      }

      await suggestChain(networkConfigHref);
      await window.keplr.enable(chainId);
      const signer = await window.keplr.getOfflineSignerOnlyAmino(chainId);

      const [account] = await signer.getAccounts();
      if (!account) {
        throw new Error(
          `No account found for wallet keplr and chain ${chainId}`
        );
      }

      setAddress(account.address as string);

      if (!signer) {
        throw new Error(
          `No offline signer found for wallet keplr and chain ${chainId}`
        );
      }

      setOfflineSigner(signer);
      setWasConnected(true);
    } catch (error: unknown) {
      console.error("Error connecting wallet:", error);
      setError((error as Error).message);
      setWasConnected(false);
    } finally {
      setIsConnecting(false);
    }
  }, [
    chainId,
    networkConfigHref,
    setAddress,
    setOfflineSigner,
    setIsConnecting,
    setError,
    setWasConnected,
  ]);

  return {
    address,
    offlineSigner,
    isConnecting,
    error,
    wasConnected,
    chainName,
    restEndpoint,
    rpcEndpoint,
    connectWallet,
    disconnect,
  };
};
