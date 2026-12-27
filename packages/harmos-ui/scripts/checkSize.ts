import { build, type Plugin } from "vite";

import { join } from "node:path";

/*
 * Guards tree shaking. The script bundles an app file that imports one component from the entry
 * of the built package, and it fails if the bundle is larger than the limit. The bundle holds the
 * code of the package and of its dependencies. React stays outside, because the app installs it.
 * The size is the unminified JavaScript in bytes, so a new version of a minifier does not move it.
 * The size leaves out the comments. The bundler writes the path of each module in a comment, and
 * that path changes with the folder of the run and with the layout of `node_modules`.
 *
 * Run `bun run build` first, because the script reads `dist`.
 */

const PACKAGE = join(import.meta.dirname, "../packages/harmos-ui");
const NAME = "@romardoinog/harmos-ui";

/*
 * Measured on 2026-12-27: one import of `Button` takes 91,867 bytes, and `tailwind-merge` is
 * 62,447 of them. The limit is the size plus a margin of 133 bytes. `NoSsr` adds the fewest bytes
 * of all component families, 267. The margin is smaller, so one more family goes over the limit.
 * A wanted change of `Button` or a new version of a dependency also moves the size. Then measure
 * again and set both numbers here.
 */
const LIMIT = 92_000;

// The path of the app file. The file does not exist: the plugin below gives its content. The
// path is inside the package, so the bundler finds the package by its own name and `exports`.
const APP_FILE = join(PACKAGE, "size-check-app.js");

// The bundler writes the path of each module in a comment line above its code.
const MODULE_PATH_LINES = /^\/\/.*\n/gm;

/** Bundles an app file that imports `names` from the package, and returns the size in bytes. */
async function measure(names: ReadonlyArray<string>): Promise<number> {
  const appFile: Plugin = {
    name: "size-check-app",
    resolveId: (id) => (id === APP_FILE ? APP_FILE : null),
    load: (id) =>
      id === APP_FILE ? `export { ${names.join(", ")} } from "${NAME}";` : null,
  };
  const result = await build({
    root: PACKAGE,
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    plugins: [appFile],
    build: {
      write: false,
      target: "es2022",
      minify: false,
      lib: { entry: APP_FILE, formats: ["es"] },
      rolldownOptions: {
        external: /^react(-dom)?(\/|$)/,
        output: { comments: false },
        onwarn: (warning, warn) => {
          // Base UI marks its files with "use client". One bundle cannot keep the mark of each
          // file, and the size does not depend on it.
          if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
        },
      },
    },
  });
  if (!Array.isArray(result) && !("output" in result)) {
    throw new Error("The build returned no bundle.");
  }
  let bytes = 0;
  for (const bundle of [result].flat()) {
    for (const file of bundle.output) {
      if (file.type !== "chunk") continue;
      // `comments: false` leaves one comment line per module, with the path of the module.
      bytes += Buffer.byteLength(file.code.replace(MODULE_PATH_LINES, ""));
    }
  }
  return bytes;
}

const format = (bytes: number) => bytes.toLocaleString("en-US");

const size = await measure(["Button"]);
console.log(
  `One import of Button: ${format(size)} bytes. The limit is ${format(LIMIT)} bytes.`,
);
if (size > LIMIT) {
  console.error(
    "The bundle is over the limit. Find the import that pulls in code that Button does not use.",
  );
  process.exit(1);
}

// Proves on each run that the limit is still close enough to show one more component family.
const withNoSsr = await measure(["Button", "NoSsr"]);
if (withNoSsr <= LIMIT) {
  console.error(
    `Button with NoSsr takes ${format(withNoSsr)} bytes, which is inside the limit. Lower the limit.`,
  );
  process.exit(1);
}
