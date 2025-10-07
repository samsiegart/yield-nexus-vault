import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type YmaxVersion = 'ymax0' | 'ymax1';

// Read ymax version from environment variable, default to ymax1
const getYmaxVersion = (): YmaxVersion => {
  const envVersion = import.meta.env.VITE_YMAX_VERSION;
  return envVersion === 'ymax0' ? 'ymax0' : 'ymax1';
};

interface UIStore {
  chainName: string;
  setChainName: (chainName: string) => void;
  ymaxVersion: YmaxVersion;
}

export const useUIStore = create<UIStore>()(
  persist(
    set => ({
      chainName: 'agoric',
      setChainName: (chainName: string) => set({ chainName }),
      ymaxVersion: getYmaxVersion(),
    }),
    {
      name: 'ui-store',
    },
  ),
);
