import type { StrategyKey } from '@/constants/strategies';

export interface BaseStrategy {
  key: StrategyKey;
  protocolId: string;
  protocolName: string;
  name: string;
  chain: string;
}

export interface SelectedStrategy {
  strategy: BaseStrategy;
  allocation: number;
}
