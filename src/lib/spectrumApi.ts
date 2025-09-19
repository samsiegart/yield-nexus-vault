import { parseAccountId, getSpectrumPoolName } from './chainMapping';

const SPECTRUM_BASE_URL = 'https://pools-api.spectrumnodes.com';
const NOBLE_TESTNET_API = 'https://noble-testnet-api.polkachu.com';
const NOBLE_MAINNET_API = 'https://noble-api.polkachu.com';

export interface SpectrumBalanceResponse {
  pool: string;
  chain: string;
  address: string;
  balance: {
    supplyBalance: number;
    borrowAmount: number;
  };
}

export interface NobleBalanceResponse {
  balances: Array<{
    denom: string;
    amount: string;
  }>;
  pagination: {
    next_key: string | null;
    total: string;
  };
}

export interface NobleVaultPositionsResponse {
  positions: Array<{
    address: string;
    vault: string;
    principal: string;
    index: string;
    amount: string;
    time: string;
  }>;
}

export interface SpectrumBalance {
  supplyBalance: bigint;
  borrowAmount: bigint;
  netBalance: bigint; // supplyBalance - borrowAmount
}

/**
 * Fetch Noble balance from the Noble API
 */
async function fetchNobleBalance(
  accountId: string,
  protocol: string,
): Promise<SpectrumBalance | null> {
  try {
    const parsed = parseAccountId(accountId);

    if (!parsed.isNoble || !parsed.nobleEnvironment) {
      return null;
    }

    const baseUrl =
      parsed.nobleEnvironment === 'testnet'
        ? NOBLE_TESTNET_API
        : NOBLE_MAINNET_API;

    const url = `${baseUrl}/cosmos/bank/v1beta1/balances/${parsed.address}`;

    console.debug(`[NobleAPI] Fetching balance from: ${url}`);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Noble API error: ${response.status} ${response.statusText}`,
      );
    }

    const data: NobleBalanceResponse = await response.json();
    console.debug(`[NobleAPI] Received balance data:`, data);

    // Find USDN balance
    const usdnBalance = data.balances?.find(b => b.denom === 'uusdn');
    const amount = usdnBalance ? BigInt(usdnBalance.amount) : 0n;

    // For Noble, we treat it as supply balance (no borrowing)
    return {
      supplyBalance: amount,
      borrowAmount: 0n,
      netBalance: amount,
    };
  } catch (error) {
    console.error(
      `[NobleAPI] Error fetching balance for ${protocol} position:`,
      error,
    );
    return null;
  }
}

/**
 * Fetch Noble vault balance from the Noble API
 */
async function fetchNobleVaultBalance(
  accountId: string,
  protocol: string,
): Promise<bigint> {
  try {
    const parsed = parseAccountId(accountId);

    if (!parsed.isNoble || !parsed.nobleEnvironment) {
      return 0n;
    }

    const baseUrl =
      parsed.nobleEnvironment === 'testnet'
        ? NOBLE_TESTNET_API
        : NOBLE_MAINNET_API;

    const url = `${baseUrl}/noble/dollar/vaults/v1/positions/${parsed.address}`;

    console.debug(`[NobleAPI] Fetching vault balance from: ${url}`);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Noble vault API error: ${response.status} ${response.statusText}`,
      );
    }

    const data: NobleVaultPositionsResponse = await response.json();
    console.debug(`[NobleAPI] Received vault positions data:`, data);

    // Sum up all vault amounts
    const totalVaultAmount =
      data.positions?.reduce((sum, position) => {
        return sum + BigInt(position.amount);
      }, 0n) || 0n;

    return totalVaultAmount;
  } catch (error) {
    console.error(
      `[NobleAPI] Error fetching vault balance for ${protocol} position:`,
      error,
    );
    return 0n;
  }
}

/**
 * Fetch the current balance for a position from Spectrum API or Noble API
 */
export async function fetchPositionBalance(
  accountId: string,
  protocol: string,
): Promise<SpectrumBalance | null> {
  try {
    const parsed = parseAccountId(accountId);

    // Handle Noble addresses
    if (parsed.isNoble) {
      const regularBalance = await fetchNobleBalance(accountId, protocol);
      const vaultBalance = await fetchNobleVaultBalance(accountId, protocol);

      if (!regularBalance) {
        return null;
      }

      // Add vault balance to the regular balance
      const totalSupplyBalance = regularBalance.supplyBalance + vaultBalance;
      const totalNetBalance = regularBalance.netBalance + vaultBalance;

      return {
        supplyBalance: totalSupplyBalance,
        borrowAmount: 0n,
        netBalance: totalNetBalance,
      };
    }

    // Handle Spectrum API addresses
    const poolName = getSpectrumPoolName(protocol);

    if (!parsed.chainName || !poolName) {
      console.warn(
        `Cannot query Spectrum API for ${protocol} on chain ${parsed.chainId}`,
      );
      return null;
    }

    const url = `${SPECTRUM_BASE_URL}/pool-balance?pool=${poolName}&chain=${parsed.chainName}&address=${parsed.address}`;

    console.debug(`[SpectrumAPI] Fetching balance from: ${url}`);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Spectrum API error: ${response.status} ${response.statusText}`,
      );
    }

    const data: SpectrumBalanceResponse = await response.json();

    console.debug(`[SpectrumAPI] Received balance data:`, data);

    // Convert to bigints and calculate net balance (supply - borrow)
    const supplyBalance = BigInt(data.balance.supplyBalance);
    const borrowAmount = BigInt(data.balance.borrowAmount);
    const netBalance = supplyBalance - borrowAmount;

    return {
      supplyBalance,
      borrowAmount,
      netBalance,
    };
  } catch (error) {
    console.error(
      `[SpectrumAPI] Error fetching balance for ${protocol} position:`,
      error,
    );
    return null;
  }
}
