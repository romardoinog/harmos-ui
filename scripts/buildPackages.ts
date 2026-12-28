import { build } from "vite";

import manifest from "../packages/harmos-ui/package.json" with { type: "json" };

import { execFileSync } from "node:child_process";
import { existsSync, globSync } from "node:fs";
import { isAbsolute, join, parse } from "node:path";

/*
 * Builds the package to `dist`: one JavaScript file and one type file per source file. The dev
 * server of Vite does not accept `.tsx` files from an installed package.
 */

const PACKAGE = join(import.meta.dirname, "../packages/harmos-ui");

/** Lists the source files that match `pattern`, without the tests beside them. */
const getSources = (pattern: string) =>
  globSync(pattern, { cwd: PACKAGE }).filter(
    (file) => !file.includes("__tests__") && !file.includes(".test."),
  );

const entry = getSources("src/**/*.{ts,tsx}").map((file) =>
  join(PACKAGE, file),
);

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

/** Lists each file that `package.json` promises to an app and that the build did not write. */
function getMissingFiles() {
  const promised = manifest.files.filter((file) => !file.includes("*"));
  for (const target of Object.values(manifest.exports)) {
    const files = typeof target === "string" ? [target] : Object.values(target);
    for (const file of files) {
      if (!file.includes("*")) promised.push(file);
      // `./*` gives each component its own path.
      else
        for (const name of components) promised.push(file.replace("*", name));
    }
  }
  return promised.filter((file) => !existsSync(join(PACKAGE, file)));
}

const components = getSources("src/components/*.{ts,tsx}").map(
  (file) => parse(file).name,
);
const missing = getMissingFiles();
if (missing.length > 0) {
  throw new Error(`package.json names missing files: ${missing.join(", ")}`);
}
console.log(`Built packages/harmos-ui: ${entry.length} files.`);
