// Spectrum API service for fetching real APR data
const isDevelopment = import.meta.env.MODE === 'development';
const BASE_URL = isDevelopment
  ? '/api/spectrum' // Use proxy in development
  : 'https://pools-api.spectrumnodes.com'; // Direct URL in production

type Chain =
  | 'ethereum'
  | 'optimism'
  | 'polygon'
  | 'arbitrum'
  | 'base'
  | 'avalanche';
type Pool = 'aave' | 'compound';

interface AprResponse {
  apr: number;
  chain: string;
  pool: string;
}

interface PoolBalanceResponse {
  balance: string;
  chain: string;
  pool: string;
  address: string;
}

/**
 * Fetch APR data for a specific pool and chain
 */
export async function fetchApr(chain: Chain, pool: Pool): Promise<number> {
  try {
    const response = await fetch(`${BASE_URL}/apr?chain=${chain}&pool=${pool}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch APR: ${response.statusText}`);
    }

    const data: AprResponse = await response.json();
    if (data.apr === null) {
      throw new Error(`Got null APR data in response`);
    }
    return data.apr;
  } catch (error) {
    console.error(`Error fetching APR for ${pool} on ${chain}:`, error);
    return 0; // Return 0 as fallback
  }
}

/**
 * Fetch pool balance for a wallet address
 */
export async function fetchPoolBalance(
  chain: Chain,
  pool: Pool,
  address: string,
): Promise<string> {
  try {
    const response = await fetch(
      `${BASE_URL}/pool-balance?pool=${pool}&chain=${chain}&address=${address}`,
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch pool balance: ${response.statusText}`);
    }

    const data: PoolBalanceResponse = await response.json();
    return data.balance;
  } catch (error) {
    console.error(
      `Error fetching pool balance for ${pool} on ${chain}:`,
      error,
    );
    return '0'; // Return 0 as fallback
  }
}
