import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Host-agnostic static SPA build -> apps/web/dist/
export default defineConfig({
  plugins: [react()],
  envDir: "../../",
  server: {
    host: "0.0.0.0",
    port: 5000,
    strictPort: true,
    allowedHosts: true,
    fs: {
      allow: ["../.."],
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
