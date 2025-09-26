import { useUIStore } from '@/store/ui';
import * as devnetClient from './devnet/client';
import * as mainnetClient from './mainnet/client';

/**
 * Get the appropriate YDS client based on the current network selection
 */
export const useYdsClient = () => {
  const { chainName } = useUIStore();

  // Return the appropriate client based on the selected network
  if (chainName === 'agoric') {
    return mainnetClient;
  } else {
    return devnetClient;
  }
};
