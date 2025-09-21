import { create } from 'zustand';

interface GetUsdcDialogState {
  isOpen: boolean;
  openDialog: () => void;
  closeDialog: () => void;
}

export const useGetUsdcDialog = create<GetUsdcDialogState>(set => ({
  isOpen: false,
  openDialog: () => set({ isOpen: true }),
  closeDialog: () => set({ isOpen: false }),
}));
