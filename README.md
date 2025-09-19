## Project info

UI for the proof-of-concept version of YMax. Generated with Lovable initially, but can't get lovable to build it after adding agoric dependencies, so the two way editing won't work (also tried replit to no avail).

## How to run it

- Use a Node runtime per `.node-version`
  - [fnm](https://github.com/Schniz/fnm) or [nvm](https://github.com/nvm-sh/nvm?tab=readme-ov-file#installing-and-updating) will do this automatically
- `corepack enable` to get [Yarn](https://yarnpkg.com/getting-started/install)
- `yarn install`
- `yarn dev` for a dev server or `yarn build && yarn preview` to test a production build

## Environment Variables

See `.env.example` to create your own `.env`. Right now it's only used for analytics and the app should still function without them (you may see some error messages in the console though).

## Usage

You can select devnet as the network in the dropdown in the nav bar and use https://devnet.faucet.agoric.net/ to get BLD and https://ymax-faucet.agoric-core.workers.dev/ to get an access token and USDC on devnet.

This should allow you to create your portfolio with your target allocations, but the USDC might not move to your positions unless the planner and relayers are running on devnet (TODO - track those statuses somehow).
