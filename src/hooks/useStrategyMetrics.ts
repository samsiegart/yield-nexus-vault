import { useQuery } from '@tanstack/react-query';
import { fetchApr } from '@/services/spectrumApi';
import type { StrategyKey } from '@/constants/strategies';

async function fetchNobleApy() {
  const aprRes = await fetch('https://worker.dollar.noble.xyz/');
  const aprJson = await aprRes.json();
  const apr = Number(aprJson.earner_rate) / 100;
  return apr;
}

async function fetchNobleTvl() {
  const tvlRes = await fetch(
    'https://noble-api.polkachu.com/cosmos/bank/v1beta1/supply/by_denom?denom=uusdn',
  );
  const tvlJson = await tvlRes.json();
  const tvl = Number(tvlJson.amount.amount) / 1_000_000;
  return tvl;
}

export const useApy = (key: StrategyKey) => {
  return useQuery({
    queryKey: ['strategyApy', key],
    queryFn: async () => {
      switch (key) {
        case 'USDNVault':
        case 'USDN':
          return fetchNobleApy();
        case 'Aave_Ethereum':
          return fetchApr('ethereum', 'aave');
        case 'Aave_Arbitrum':
          return fetchApr('arbitrum', 'aave');
        case 'Compound_Ethereum':
          return fetchApr('ethereum', 'compound');
        default:
          return 0;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useTvl = (key: StrategyKey) => {
  return useQuery({
    queryKey: ['strategyTvl', key],
    queryFn: async () => {
      switch (key) {
        case 'USDNVault':
        case 'USDN':
          return fetchNobleTvl();
        case 'Aave_Ethereum':
          return 1250000000; // $1.25B placeholder
        case 'Aave_Arbitrum':
          return 850000000; // $850M placeholder
        case 'Compound_Ethereum':
          return 950000000; // $950M placeholder
        default:
          return 0;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
};
