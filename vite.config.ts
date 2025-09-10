import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api/spectrum": {
        target: "https://pools-api.spectrumnodes.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/spectrum/, ""),
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(
    Boolean
  ),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@noble/hashes/sha2": "@noble/hashes/sha256",
    },
  },
  optimizeDeps: {
    include: [
      "@noble/hashes",
      "@noble/curves",
      "@noble/hashes/pbkdf2",
      "@noble/hashes/sha256",
    ],
  },
  build: {
    rollupOptions: {
      external: (id) => {
        // Don't externalize @noble/hashes, let it be bundled
        if (id.includes("@noble/hashes")) return false;
        return false;
      },
    },
  },
}));
