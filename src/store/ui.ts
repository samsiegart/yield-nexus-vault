import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type YmaxVersion = 'ymax0' | 'ymax1';

interface UIStore {
  chainName: string;
  setChainName: (chainName: string) => void;
  ymaxVersion: YmaxVersion;
  setYmaxVersion: (ymaxVersion: YmaxVersion) => void;
}

export const useUIStore = create<UIStore>()(
  persist(
    set => ({
      chainName: 'agoric',
      setChainName: (chainName: string) => set({ chainName }),
      ymaxVersion: 'ymax1',
      setYmaxVersion: (ymaxVersion: YmaxVersion) => set({ ymaxVersion }),
    }),
    {
      name: 'ui-store',
    },
  ),
);
