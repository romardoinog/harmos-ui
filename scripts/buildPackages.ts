import { build } from "vite";

import { execFileSync } from "node:child_process";
import { globSync } from "node:fs";
import { isAbsolute, join } from "node:path";

/*
 * Builds the package to `dist`: one JavaScript file and one type file per source file. The dev
 * server of Vite does not accept `.tsx` files from an installed package.
 */

const PACKAGE = join(import.meta.dirname, "../packages/harmos-ui");

const entry = globSync("src/**/*.{ts,tsx}", { cwd: PACKAGE })
  .filter((file) => !file.includes("__tests__"))
  .map((file) => join(PACKAGE, file));

await build({
  root: PACKAGE,
  configFile: false,
  publicDir: false,
  logLevel: "warn",
  build: {
    target: "es2022",
    minify: false,
    lib: { entry, formats: ["es"] },
    rolldownOptions: {
      // The app installs the dependencies, so an import of a package stays an import.
      external: (id) => !id.startsWith(".") && !isAbsolute(id),
      output: {
        preserveModules: true,
        preserveModulesRoot: join(PACKAGE, "src"),
        entryFileNames: "[name].js",
      },
    },
  },
});
execFileSync("bunx", ["tsc", "-p", "tsconfig.build.json"], {
  cwd: PACKAGE,
  stdio: "inherit",
});
console.log(`Built packages/harmos-ui: ${entry.length} files.`);
