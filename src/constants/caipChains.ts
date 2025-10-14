export const CAIP_CHAIN_NAMES: Record<string, string> = {
  // Cosmos chains
  'cosmos:agoric-3': 'Agoric',
  'cosmos:noble-1': 'Noble',

  // EVM chains (EIP-155)
  'eip155:1': 'Ethereum',
  'eip155:42161': 'Arbitrum',
  'eip155:10': 'Optimism',
  'eip155:8453': 'Base',
  'eip155:43114': 'Avalanche',
  'eip155:137': 'Polygon',
  'eip155:56': 'BNB Chain',
};

export const getChainReference = (caipChainId: string): string => {
  const parts = caipChainId.split(':');
  return parts[1] || caipChainId;
};

export const getChainNamespace = (caipChainId: string): string => {
  const parts = caipChainId.split(':');
  return parts[0] || '';
};

export const getChainName = (caipChainId: string): string => {
  return CAIP_CHAIN_NAMES[caipChainId] || caipChainId;
};
