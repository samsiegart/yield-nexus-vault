import { create } from 'zustand';
import type { BaseStrategy, SelectedStrategy } from '@/types/portfolio';

interface EditPortfolioStore {
  selectedStrategies: SelectedStrategy[];
  pendingStrategyToAdd: BaseStrategy | null;

  // Actions
  setSelectedStrategies: (
    strategies:
      | SelectedStrategy[]
      | ((prev: SelectedStrategy[]) => SelectedStrategy[]),
  ) => void;
  addStrategy: (strategy: SelectedStrategy) => void;
  removeStrategy: (strategyKey: string) => void;
  updateStrategyAllocation: (strategyKey: string, allocation: number) => void;
  setPendingStrategyToAdd: (strategy: BaseStrategy | null) => void;
  clearPendingStrategy: () => void;
  reset: () => void;
}

const initialState = {
  selectedStrategies: [],
  pendingStrategyToAdd: null,
};

export const useEditPortfolioStore = create<EditPortfolioStore>(set => ({
  ...initialState,

  setSelectedStrategies: strategies =>
    set(state => ({
      selectedStrategies:
        typeof strategies === 'function'
          ? strategies(state.selectedStrategies)
          : strategies,
    })),

  addStrategy: strategy =>
    set(state => ({
      selectedStrategies: [...state.selectedStrategies, strategy],
    })),

  removeStrategy: strategyKey =>
    set(state => ({
      selectedStrategies: state.selectedStrategies.filter(
        s => s.strategy.key !== strategyKey,
      ),
    })),

  updateStrategyAllocation: (strategyKey, allocation) =>
    set(state => ({
      selectedStrategies: state.selectedStrategies.map(s =>
        s.strategy.key === strategyKey ? { ...s, allocation } : s,
      ),
    })),

  setPendingStrategyToAdd: strategy => set({ pendingStrategyToAdd: strategy }),

  clearPendingStrategy: () => set({ pendingStrategyToAdd: null }),

  reset: () => set(initialState),
}));
