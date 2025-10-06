import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type YmaxVersion = 'ymax0' | 'ymax1';

interface YmaxVersionStore {
  version: YmaxVersion;
  setVersion: (version: YmaxVersion) => void;
}

export const useYmaxVersionStore = create<YmaxVersionStore>()(
  persist(
    set => ({
      version: 'ymax0',
      setVersion: version => set({ version }),
    }),
    {
      name: 'ymax-version',
    },
  ),
);
