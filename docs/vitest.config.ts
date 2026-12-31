import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from `vite.config.ts`, because the tests need no Start plugin: they render the router
// without a browser, as the build does.
export default defineConfig({
  plugins: [react()],
  test: { environment: "node" },
});
