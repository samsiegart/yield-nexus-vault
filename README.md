## Project info

UI for the proof-of-concept version of YMax. Generated with Lovable initially, but can't get lovable to build it after adding agoric dependencies, so the two way editing won't work (also tried replit to no avail).

## How can I edit this code?

There are several ways of editing your application.

**Use your preferred IDE**

The only requirement is having Node.js & yarn installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
yarn install

# Step 4: Start the development server with auto-reloading and an instant preview.
yarn dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Agoric/ui-kit
- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS


## Deployment:

There is CD pipeline which automatically deploys "main" to github pages on push.

**⚠️ Manual deployment Incase CD not working:**

Follow these steps:

```sh
yarn install && yarn build && yarn deploy
```
^ This will build & publish your local changes to github pages. Make sure you deploy code from `main` branch

