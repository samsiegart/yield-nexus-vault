import { useUIStore } from '@/store/ui';
import * as devnetClientYmax0 from './devnetYmax0/client';
import * as devnetClientYmax1 from './devnetYmax1/client';
import * as mainnetClientYmax0 from './mainnetYmax0/client';
import * as mainnetClientYmax1 from './mainnetYmax1/client';

/**
 * Get the appropriate YDS client based on the current network selection
 */
export const useYdsClient = () => {
  const { chainName, ymaxVersion } = useUIStore();

  // Return the appropriate client based on the selected network
  if (chainName === 'agoric') {
    return ymaxVersion === 'ymax0' ? mainnetClientYmax0 : mainnetClientYmax1;
  } else {
    return ymaxVersion === 'ymax0' ? devnetClientYmax0 : devnetClientYmax1;
  }
};
