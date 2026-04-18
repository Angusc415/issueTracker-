import { defineConfig } from "vite";

const api = "http://localhost:3000";

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      "/projects": api,
      "/issues": api,
      "/test-db": api,
    },
  },
});
