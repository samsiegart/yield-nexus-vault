import type { StrategyKey } from '@/constants/strategies';

export interface BaseStrategy {
  key: StrategyKey;
  protocol: string;
  name: string;
  chain: string;
}

export interface SelectedStrategy {
  strategy: BaseStrategy;
  allocation: number;
}
