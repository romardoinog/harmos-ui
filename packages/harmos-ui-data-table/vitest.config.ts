import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Node leaves `node_modules` alone and would load a second React next to the one of the tests.
    server: { deps: { inline: [/@romardoinog\/harmos-ui/] } },
  },
});
