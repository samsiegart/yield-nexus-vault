// Chain ID to Spectrum API chain name mapping
const CHAIN_ID_TO_SPECTRUM: Record<string, string> = {
  '1': 'ethereum',
  '10': 'optimism',
  '137': 'polygon',
  '42161': 'arbitrum',
  '8453': 'base',
  '43114': 'avalanche',
};

// Noble chain IDs
const NOBLE_CHAIN_IDS = {
  'grand-1': 'testnet',
  'noble-1': 'mainnet',
};

export interface ParsedAccountId {
  chainId: string;
  address: string;
  chainName: string | null;
  isNoble: boolean;
  nobleEnvironment?: 'testnet' | 'mainnet';
}

/**
 * Parse an account ID in the format "eip155:chainId:address" or "cosmos:chainId:address"
 * and extract the chain ID, address, and map to appropriate chain name
 */
export function parseAccountId(accountId: string): ParsedAccountId {
  const parts = accountId.split(':');
  if (parts.length !== 3) {
    throw new Error(`Invalid account ID format: ${accountId}`);
  }

  const [prefix, chainId, address] = parts;

  if (prefix === 'eip155') {
    const chainName = CHAIN_ID_TO_SPECTRUM[chainId] || null;
    return { chainId, address, chainName, isNoble: false };
  } else if (prefix === 'cosmos') {
    const nobleEnvironment =
      NOBLE_CHAIN_IDS[chainId as keyof typeof NOBLE_CHAIN_IDS];
    if (nobleEnvironment) {
      return {
        chainId,
        address,
        chainName: null,
        isNoble: true,
        nobleEnvironment: nobleEnvironment as 'testnet' | 'mainnet',
      };
    }
    throw new Error(`Unsupported cosmos chain: ${chainId}`);
  } else {
    throw new Error(`Unsupported account ID prefix: ${prefix}`);
  }
}

/**
 * Get the Spectrum API pool name from a protocol name
 */
export function getSpectrumPoolName(protocol: string): string {
  return protocol.toLowerCase();
}

/**
 * Check if a position can be queried via Spectrum API or Noble API
 */
export function canQuerySpectrumBalance(
  accountId: string,
  protocol: string,
): boolean {
  try {
    const parsed = parseAccountId(accountId);
    return parsed.chainName !== null || parsed.isNoble;
  } catch {
    return false;
  }
}
