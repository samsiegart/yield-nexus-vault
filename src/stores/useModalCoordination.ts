import { create } from 'zustand';

interface ModalCoordinationStore {
  preventRedirect: boolean;
  setPreventRedirect: (prevent: boolean) => void;
}

/**
 * Lightweight store for coordinating modal state with route redirects.
 * Separated from UI store to avoid unnecessary re-renders.
 */
export const useModalCoordination = create<ModalCoordinationStore>(set => ({
  preventRedirect: false,
  setPreventRedirect: (prevent: boolean) => set({ preventRedirect: prevent }),
}));
