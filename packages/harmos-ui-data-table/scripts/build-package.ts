import { build } from "vite";

import packageJson from "../package.json" with { type: "json" };

import { execFileSync } from "node:child_process";
import { existsSync, globSync } from "node:fs";
import { isAbsolute, join } from "node:path";

/*
 * Builds the package to `dist`: one JavaScript file and one type file per source file. The dev
 * server of Vite does not accept `.tsx` files from an installed package.
 */

const ROOT = join(import.meta.dirname, "..");

/** Returns every file that `exports` names. An entry is a path, or a path per condition. */
function listExportTargets(
  exports: Readonly<Record<string, string | Readonly<Record<string, string>>>>,
): ReadonlyArray<string> {
  const targets: Array<string> = [];
  for (const entry of Object.values(exports)) {
    if (typeof entry === "string") targets.push(entry);
    else targets.push(...Object.values(entry));
  }
  return targets;
}

/** A test of one file stands next to it, and a `__tests__` folder also holds shared helpers. */
const TEST_FILE = /__tests__|\.test\.tsx?$/;

const entry = globSync("src/**/*.{ts,tsx}", { cwd: ROOT })
  .filter((file) => !TEST_FILE.test(file))
  .map((file) => join(ROOT, file));

await build({
  root: ROOT,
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
        preserveModulesRoot: join(ROOT, "src"),
        entryFileNames: "[name].js",
      },
    },
  },
});
execFileSync("bunx", ["tsc", "-p", "tsconfig.build.json"], {
  cwd: ROOT,
  stdio: "inherit",
});
console.log(`Built ${entry.length} files.`);

// Each path of `exports` names a file by hand. A moved source file would leave a path that an
// app cannot import, and no type error shows it.
const missing = listExportTargets(packageJson.exports).filter(
  (target) => !target.includes("*") && !existsSync(join(ROOT, target)),
);
if (missing.length > 0) {
  console.error(
    `\`exports\` names files that do not exist: ${missing.join(", ")}`,
  );
  process.exit(1);
}
