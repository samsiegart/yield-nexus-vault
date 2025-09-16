import { useEffect, useRef } from "react";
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

export const useWalletAutoReconnect = () => {
  const { chainName } = useUIStore();
  const {
    address,
    isConnecting,
    wasConnected,
    setAddress,
    setOfflineSigner,
    setIsConnecting,
    setError,
    setWasConnected,
  } = useWalletStore();

  const isAutoReconnecting = useRef(false);
  const chainId = chains[chainName].chainId;
  const networkConfigHref = chains[chainName].networkConfigHref;

  // Auto-reconnect if user was previously connected - only runs once at app level
  useEffect(() => {
    if (
      wasConnected &&
      !address &&
      !isConnecting &&
      !isAutoReconnecting.current
    ) {
      console.log("Auto-reconnecting wallet...");
      isAutoReconnecting.current = true;

      const autoReconnect = async () => {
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
        } catch (error: unknown) {
          console.error("Auto-reconnection failed:", error);
          setError((error as Error).message);
          setWasConnected(false);
        } finally {
          setIsConnecting(false);
          isAutoReconnecting.current = false;
        }
      };

      autoReconnect();
    }
  }, [
    wasConnected,
    address,
    isConnecting,
    chainId,
    networkConfigHref,
    setAddress,
    setOfflineSigner,
    setIsConnecting,
    setError,
    setWasConnected,
  ]);
};
