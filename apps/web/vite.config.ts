import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Host-agnostic static SPA build -> apps/web/dist/
export default defineConfig({
  plugins: [react()],
  envDir: "../../",
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
