import { build, type Plugin, type Rolldown } from "vite";

import { join } from "node:path";

/*
 * Guards the lazy parts and tree shaking. The script bundles an app file that imports `DataTable`
 * from the entry of the built package. It fails if the code of a plain table is larger than the
 * limit, or if that code holds a part that must load on demand.
 *
 * A plain table is the code that loads with the import: the entry chunk and the chunks that it
 * imports statically. A chunk behind `import()` loads only when its part opens, so it does not
 * count. React and `@romardoinog/harmos-ui` stay outside, because the app installs them.
 *
 * The size is the unminified JavaScript in bytes, so a new version of a minifier does not move it.
 * The size leaves out the comments. The bundler writes the path of each module in a comment, and
 * that path changes with the folder of the run.
 *
 * Run `bun run build` first, because the script reads `dist`.
 */

const ROOT = join(import.meta.dirname, "..");
const NAME = "@romardoinog/harmos-ui-data-table";

/*
 * Measured on 2026-12-31 after version 0.8.0. A plain table takes 662,842 bytes, and 200,732 bytes
 * more load on demand. Without the lazy parts, version 0.2.4 took 726,390 bytes. The limit is the
 * size plus a margin of 156 bytes. A wanted change of the table also moves the size. Then measure
 * again and set the numbers here.
 */
const LIMIT = 662_998;

/** The files that a plain table must not load. Each one is the entry of a part that opens on demand. */
const LAZY_FILES: ReadonlyArray<string> = [
  "dist/components/panels/columns/ColumnsPanel.js",
  "dist/components/panels/filters/FilterPanel.js",
  "dist/components/panels/pivot/PivotPanel.js",
  "dist/components/header/CardSortMenu.js",
  "dist/components/formulas/ComputedColumnForm.js",
  "dist/components/formulas/FormulaBar.js",
  "dist/components/formulas/FormulaHighlights.js",
  "dist/components/editors/FormulaEditor.js",
  "dist/features/formulas/create-formula-runtime.js",
  "dist/features/exporting/utils/create-csv.js",
  "dist/features/exporting/utils/create-excel-file.js",
  "dist/features/exporting/utils/print-table.js",
];

// The path of the app file. The file does not exist: the plugin below gives its content. The
// path is inside the package, so the bundler finds the package by its own name and `exports`.
const APP_FILE = join(ROOT, "size-check-app.js");

// The bundler writes the path of each module in a comment line above its code.
const MODULE_PATH_LINES = /^\/\/.*\n/gm;

type Chunk = Rolldown.OutputChunk;

/** Bundles an app file that imports `DataTable` from the package, and returns the chunks by name. */
async function bundle(): Promise<ReadonlyMap<string, Chunk>> {
  const appFile: Plugin = {
    name: "size-check-app",
    resolveId: (id) => (id === APP_FILE ? APP_FILE : null),
    load: (id) =>
      id === APP_FILE ? `export { DataTable } from "${NAME}";` : null,
  };
  const result = await build({
    root: ROOT,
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
        external: /^(react|react-dom|@romardoinog\/harmos-ui)(\/|$)/,
        output: { comments: false },
      },
    },
  });
  if (!Array.isArray(result) && !("output" in result)) {
    throw new Error("The build returned no bundle.");
  }
  const chunks = new Map<string, Chunk>();
  for (const output of [result].flat()) {
    for (const file of output.output) {
      if (file.type === "chunk") chunks.set(file.fileName, file);
    }
  }
  return chunks;
}

/** Returns the chunks that load with the import: the entry and what it imports statically. */
function getStaticChunks(
  chunks: ReadonlyMap<string, Chunk>,
): ReadonlySet<Chunk> {
  const loaded = new Set<Chunk>();
  const waiting: Array<Chunk> = [];
  for (const chunk of chunks.values()) if (chunk.isEntry) waiting.push(chunk);
  for (let chunk = waiting.pop(); chunk != null; chunk = waiting.pop()) {
    if (loaded.has(chunk)) continue;
    loaded.add(chunk);
    for (const fileName of chunk.imports) {
      const imported = chunks.get(fileName) ?? null;
      if (imported != null) waiting.push(imported);
    }
  }
  return loaded;
}

/** Adds up the code of some chunks in bytes, and lists the files of the package in them. */
function measure(chunks: Iterable<Chunk>) {
  let bytes = 0;
  const files = new Set<string>();
  for (const chunk of chunks) {
    // `comments: false` leaves one comment line per module, with the path of the module.
    bytes += Buffer.byteLength(chunk.code.replace(MODULE_PATH_LINES, ""));
    for (const id of chunk.moduleIds) files.add(id.replace(`${ROOT}/`, ""));
  }
  return { bytes, files };
}

const format = (bytes: number) => bytes.toLocaleString("en-US");

const chunks = await bundle();
const staticChunks = getStaticChunks(chunks);
const plain = measure(staticChunks);
const lazy = measure(
  [...chunks.values()].filter((chunk) => !staticChunks.has(chunk)),
);
console.log(
  `A plain table: ${format(plain.bytes)} bytes. The limit is ${format(LIMIT)} bytes. On demand: ${format(lazy.bytes)} bytes more.`,
);

const loadedLazyFiles = LAZY_FILES.filter((file) => plain.files.has(file));
if (loadedLazyFiles.length > 0) {
  console.error(
    `A plain table loads parts that must load on demand: ${loadedLazyFiles.join(", ")}. Find the static import that leads to each one.`,
  );
  process.exit(1);
}
const missingLazyFiles = LAZY_FILES.filter((file) => !lazy.files.has(file));
if (missingLazyFiles.length > 0) {
  console.error(
    `The bundle has no ${missingLazyFiles.join(", ")}. Correct the list of the lazy files in this script.`,
  );
  process.exit(1);
}
if (plain.bytes > LIMIT) {
  console.error(
    "The bundle is over the limit. Find the import that pulls in code that a plain table does not use.",
  );
  process.exit(1);
}
