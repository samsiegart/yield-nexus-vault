import { defineConfig } from 'orval';

// Generates typed fetch clients for both devnet and mainnet YMax data services
export default defineConfig({
  ymaxDataServiceDevnet: {
    input: {
      target:
        'https://ymax-data-service-devnet.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/devnet/client.ts',
      schemas: 'src/services/yds/devnet/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://ymax-data-service-devnet.agoric-core.workers.dev',
    },
  },
  ymaxDataServiceMainnet: {
    input: {
      target:
        'https://ymax-data-service-mainnet.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/mainnet/client.ts',
      schemas: 'src/services/yds/mainnet/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://ymax-data-service-mainnet.agoric-core.workers.dev',
    },
  },
});
