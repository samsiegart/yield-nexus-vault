import { defineConfig } from 'orval';

// Generates typed fetch clients for both devnet and mainnet YMax data services
export default defineConfig({
  ymaxDataServiceDevnetYmax0: {
    input: {
      target:
        'https://ymax-data-service-devnet.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/devnetYmax0/client.ts',
      schemas: 'src/services/yds/devnetYmax0/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://ymax-data-service-devnet.agoric-core.workers.dev',
    },
  },
  ymaxDataServiceDevnetYmax1: {
    input: {
      target: 'https://yds-devnet1.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/devnetYmax1/client.ts',
      schemas: 'src/services/yds/devnetYmax1/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://yds-devnet1.agoric-core.workers.dev',
    },
  },
  ymaxDataServiceMainnetYmax0: {
    input: {
      target:
        'https://ymax-data-service-mainnet.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/mainnetYmax0/client.ts',
      schemas: 'src/services/yds/mainnetYmax0/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://ymax-data-service-mainnet.agoric-core.workers.dev',
    },
  },
  ymaxDataServiceMainnetYmax1: {
    input: {
      target: 'https://yds-mainnet1.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/mainnetYmax1/client.ts',
      schemas: 'src/services/yds/mainnetYmax1/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://yds-mainnet1.agoric-core.workers.dev',
    },
  },
});
