import type { BaseStrategy } from '@/types/portfolio';

export const BASE_STRATEGIES: BaseStrategy[] = [
  {
    key: 'USDN',
    protocol: 'Noble',
    name: 'USDN',
    chain: 'Noble',
  },
  {
    key: 'Aave_Ethereum',
    protocol: 'AAVE',
    name: 'USDC',
    chain: 'Ethereum',
  },
  {
    key: 'Aave_Arbitrum',
    protocol: 'AAVE',
    name: 'USDC',
    chain: 'Arbitrum',
  },
  {
    key: 'Compound_Ethereum',
    protocol: 'Compound',
    name: 'USDC',
    chain: 'Ethereum',
  },
  {
    key: 'USDNVault',
    protocol: 'Noble',
    name: 'USDN Vault',
    chain: 'Noble',
  },
];

export const PoolPlaces = {
  USDN: { protocol: 'USDN', vault: null, chainName: 'noble' }, // MsgSwap only
  USDNVault: { protocol: 'USDN', vault: 1, chainName: 'noble' }, // MsgSwap, MsgLock
  Aave_Ethereum: { protocol: 'Aave', chainName: 'Ethereum' },
  Aave_Avalanche: { protocol: 'Aave', chainName: 'Avalanche' },
  Aave_Optimism: { protocol: 'Aave', chainName: 'Optimism' },
  Aave_Arbitrum: { protocol: 'Aave', chainName: 'Arbitrum' },
  Aave_Polygon: { protocol: 'Aave', chainName: 'Polygon' },
  Aave_Fantom: { protocol: 'Aave', chainName: 'Fantom' },
  Aave_Binance: { protocol: 'Aave', chainName: 'Binance' },
  Compound_Ethereum: { protocol: 'Compound', chainName: 'Ethereum' },
  Compound_Avalanche: { protocol: 'Compound', chainName: 'Avalanche' },
  Compound_Optimism: { protocol: 'Compound', chainName: 'Optimism' },
  Compound_Arbitrum: { protocol: 'Compound', chainName: 'Arbitrum' },
  Compound_Polygon: { protocol: 'Compound', chainName: 'Polygon' },
  Compound_Fantom: { protocol: 'Compound', chainName: 'Fantom' },
  Compound_Binance: { protocol: 'Compound', chainName: 'Binance' },
};

export type StrategyKey = keyof typeof PoolPlaces;
