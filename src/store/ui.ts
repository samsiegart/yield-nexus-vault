import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIStore {
  chainName: string;
  setChainName: (chainName: string) => void;
}

export const useUIStore = create<UIStore>()(
  persist(
    set => ({
      chainName: 'agoric-devnet',
      setChainName: (chainName: string) => set({ chainName }),
    }),
    {
      name: 'ui-store',
    },
  ),
);
