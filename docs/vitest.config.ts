import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from `vite.config.ts`, because the tests need no Start plugin: they render the router
// without a browser, as the build does.
export default defineConfig({
  // The same constant as in `vite.config.ts`.
  define: { __BUILD_YEAR__: new Date().getFullYear() },
  plugins: [react()],
  test: { environment: "node" },
});
