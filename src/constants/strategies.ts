export type StrategyKey = string;

export interface InstrumentStrategy {
  key: StrategyKey;
  instrumentId: string;
  protocolId: string;
  protocolName: string;
  networkId: string;
  networkName: string;
  assetSymbol: string;
  baseApy?: number;
}
