import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OfflineSigner } from "@cosmjs/proto-signing";

interface WalletStore {
  address: string;
  offlineSigner: OfflineSigner | undefined;
  isConnecting: boolean;
  error: string | null;
  wasConnected: boolean; // Only this gets persisted

  // Actions
  setAddress: (address: string) => void;
  setOfflineSigner: (signer: OfflineSigner | undefined) => void;
  setIsConnecting: (connecting: boolean) => void;
  setError: (error: string | null) => void;
  setWasConnected: (connected: boolean) => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    (set) => ({
      address: "",
      offlineSigner: undefined,
      isConnecting: false,
      error: null,
      wasConnected: false,

      setAddress: (address) => set({ address }),
      setOfflineSigner: (signer) => set({ offlineSigner: signer }),
      setIsConnecting: (connecting) => set({ isConnecting: connecting }),
      setError: (error) => set({ error }),
      setWasConnected: (connected) => set({ wasConnected: connected }),
      disconnect: () =>
        set({
          address: "",
          offlineSigner: undefined,
          error: null,
          wasConnected: false,
        }),
    }),
    {
      name: "wallet-store",
      // Only persist the connection status, not sensitive wallet data
      partialize: (state) => ({
        wasConnected: state.wasConnected,
      }),
    }
  )
);
