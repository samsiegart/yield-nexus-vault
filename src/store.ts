import { create } from 'zustand';

// Define Amount type based on the pattern used in the codebase
type Amount<T> = { brand: Brand<T>; value: bigint };
type Brand<T> = { name: T };

export interface PositionData {
  protocol: string;
  accountId: string;
  netTransfers: Amount<'nat'>;
  totalIn: Amount<'nat'>;
  totalOut: Amount<'nat'>;
  balance?: {
    supplyBalance: bigint;
    borrowAmount: bigint;
    netBalance: bigint;
  };
}

export interface Position {
  key: string;
  loading: boolean;
  error?: Error;
  data?: PositionData;
}

export interface PortfolioData {
  portfolioOfferId: string | null;
  targetAllocations: Record<string, number>;
  accountIdByChain: Record<string, string>;
}

interface PortfolioStore {
  loading: boolean;
  error?: Error;
  setLoading: (loading: boolean) => void;
  setError: (error: Error) => void;
  data?: PortfolioData;
  setData: (data: PortfolioData) => void;
  reset: () => void;
  positions: Record<string, Position>;
  setPositionData: (positionKey: string, updates: Partial<Position>) => void;
  setPositions: (positions: Position[]) => void;
}

export const usePortfolioStore = create<PortfolioStore>((set, get) => ({
  loading: false,
  error: undefined,
  data: undefined,
  positions: {},

  setLoading: (loading: boolean) => set({ loading }),

  setError: (error: Error) => set({ error }),

  setData: (data: PortfolioData) => set({ data }),

  reset: () =>
    set({
      loading: false,
      error: undefined,
      data: undefined,
      positions: {},
    }),

  setPositionData: (positionKey: string, updates: Partial<Position>) => {
    set(state => ({
      positions: {
        ...state.positions,
        [positionKey]: {
          ...state.positions[positionKey],
          ...updates,
          key: positionKey,
        },
      },
    }));
  },

  setPositions: (positions: Position[]) => {
    const positionsMap = positions.reduce(
      (acc, position) => {
        acc[position.key] = position;
        return acc;
      },
      {} as Record<string, Position>,
    );

    set({ positions: positionsMap });
  },
}));
