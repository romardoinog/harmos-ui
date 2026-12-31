import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // A git worktree of an agent holds a copy of every test, which would run again from here.
    exclude: [...configDefaults.exclude, ".claude/**"],
    // Node leaves `node_modules` alone and would load a second React next to the one of the tests.
    server: { deps: { inline: [/@romardoinog\/harmos-ui/] } },
  },
});
