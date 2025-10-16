import { create } from 'zustand';

interface FeatureFlagsStore {
  showOptimizationSuggestions: boolean;
  setShowOptimizationSuggestions: (value: boolean) => void;
}

export const useFeatureFlagsStore = create<FeatureFlagsStore>(set => ({
  // Default to true
  showOptimizationSuggestions: true,
  setShowOptimizationSuggestions: (value: boolean) =>
    set({ showOptimizationSuggestions: value }),
}));
