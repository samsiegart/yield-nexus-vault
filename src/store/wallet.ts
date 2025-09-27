import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { OfflineSigner } from '@cosmjs/proto-signing';

interface WalletStore {
  address: string;
  offlineSigner: OfflineSigner | undefined;
  isConnecting: boolean;
  error: string | null;
  wasConnected: boolean; // Only this gets persisted
  hasRedirectedToDashboard: boolean;

  // Actions
  setAddress: (address: string) => void;
  setOfflineSigner: (signer: OfflineSigner | undefined) => void;
  setIsConnecting: (connecting: boolean) => void;
  setError: (error: string | null) => void;
  setWasConnected: (connected: boolean) => void;
  setHasRedirectedToDashboard: () => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    set => ({
      address: '',
      offlineSigner: undefined,
      isConnecting: false,
      error: null,
      wasConnected: false,
      hasRedirectedToDashboard: false,

      setAddress: address => set({ address }),
      setOfflineSigner: signer => set({ offlineSigner: signer }),
      setIsConnecting: connecting => set({ isConnecting: connecting }),
      setError: error => set({ error }),
      setWasConnected: connected => set({ wasConnected: connected }),
      setHasRedirectedToDashboard: () =>
        set(state =>
          state.hasRedirectedToDashboard
            ? state
            : { hasRedirectedToDashboard: true },
        ),
      disconnect: () =>
        set(state => ({
          address: '',
          offlineSigner: undefined,
          error: null,
          wasConnected: false,
          hasRedirectedToDashboard: state.hasRedirectedToDashboard,
        })),
    }),
    {
      name: 'wallet-store',
      // Only persist the connection status, not sensitive wallet data
      partialize: state => ({
        wasConnected: state.wasConnected,
        hasRedirectedToDashboard: state.hasRedirectedToDashboard,
      }),
    },
  ),
);
