import { defineConfig } from 'orval';

// XXX currently just the devnet instance; we may want to add mainnet later
// Generates a typed fetch client for the YMax public data service
export default defineConfig({
  ymaxDataService: {
    input: {
      target:
        'https://ymax-data-service-devnet.agoric-core.workers.dev/openapi.json',
    },
    output: {
      target: 'src/services/yds/client.ts',
      schemas: 'src/services/yds/schemas',
      client: 'react-query',
      clean: true,
      httpClient: 'fetch',
      prettier: true,
      baseUrl: 'https://ymax-data-service-devnet.agoric-core.workers.dev',
    },
  },
});
