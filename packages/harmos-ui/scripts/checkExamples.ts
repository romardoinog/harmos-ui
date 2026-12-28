import ts from "typescript";

import manifest from "../packages/harmos-ui/package.json" with { type: "json" };

import { readFileSync } from "node:fs";
import { basename, join } from "node:path";

/*
 * Type-checks the code of the guides, so that an app or an agent can copy it. The script takes
 * each `tsx` block of `EXAMPLES.md`, and each `tsx` block of `AGENTS.md` that imports from the
 * package. It compiles them against `src`. It writes no file: the compiler reads the blocks from
 * memory.
 */

const ROOT = join(import.meta.dirname, "..");
const PACKAGE = join(ROOT, "packages/harmos-ui");
const GUIDES = ["EXAMPLES.md", "AGENTS.md"];

/** A `tsx` block of a guide. The groups are the indentation of the block and its code. */
const TSX_BLOCK = /^( *)```tsx\n(.*?)^\1```$/gms;
const PACKAGE_IMPORT = /^\s*(?:import|\}) .*from "@romardoinog\/harmos-ui/m;

/** What the examples use of the app around them. */
const APP_FILE = "declare function App(): React.JSX.Element;\n";

/** Maps each name of `exports` to the source file behind it, without its extension. */
function getSourcePaths() {
  const paths: Record<string, Array<string>> = {};
  for (const [name, target] of Object.entries(manifest.exports)) {
    if (typeof target === "string") continue;
    const source = target.types
      .replace("./dist/", "./packages/harmos-ui/src/")
      .replace(".d.ts", "");
    paths[join(manifest.name, name)] = [source];
  }
  return paths;
}

/**
 * Reads the complete examples. The path of an example names its guide, and empty lines stand
 * above the code. An error then has the line of the guide.
 */
function readExamples() {
  const examples = new Map<string, string>();
  for (const guide of GUIDES) {
    const text = readFileSync(join(PACKAGE, guide), "utf8");
    for (const { index, 2: code = "" } of text.matchAll(TSX_BLOCK)) {
      // A block of `AGENTS.md` without an import is a part of an example, and does not compile.
      if (guide === "AGENTS.md" && !PACKAGE_IMPORT.test(code)) continue;
      const line = text.slice(0, index).split("\n").length;
      // Each block has its own folder, so that `./theme` finds the theme of the same guide.
      const isTheme = code.includes("export const theme =");
      const file = isTheme ? "theme.ts" : `line-${line}.tsx`;
      examples.set(join(PACKAGE, guide, file), "\n".repeat(line) + code);
    }
  }
  return examples;
}

const { config } = ts.readConfigFile(
  join(ROOT, "tsconfig.json"),
  ts.sys.readFile,
);
const { options } = ts.convertCompilerOptionsFromJson(
  { ...config.compilerOptions, paths: getSourcePaths() },
  ROOT,
);
const examples = readExamples();
if (examples.size === 0) throw new Error("The guides hold no example.");
examples.set(join(PACKAGE, "app.d.ts"), APP_FILE);

const host = ts.createCompilerHost(options);
const { fileExists, directoryExists, readFile, getSourceFile } = host;
host.fileExists = (file) => examples.has(file) || fileExists(file);
// On the disk a guide is a file, but here it is the folder of its examples.
host.directoryExists = (path) =>
  GUIDES.includes(basename(path)) || directoryExists?.(path) === true;
host.readFile = (file) => examples.get(file) ?? readFile(file);
host.getSourceFile = (file, version, ...rest) => {
  const code = examples.get(file);
  if (code == null) return getSourceFile(file, version, ...rest);
  return ts.createSourceFile(file, code, version);
};

const program = ts.createProgram([...examples.keys()], options, host);
const errors = ts.getPreEmitDiagnostics(program);
for (const { file, start, messageText } of errors) {
  const message = ts.flattenDiagnosticMessageText(messageText, "\n");
  if (file == null || start == null) {
    console.error(message);
    continue;
  }
  const { line, character } = file.getLineAndCharacterOfPosition(start);
  const guide = GUIDES.find((name) => file.fileName.includes(name));
  const place = guide == null ? file.fileName : `packages/harmos-ui/${guide}`;
  console.error(`${place}:${line + 1}:${character + 1} ${message}`);
}
if (errors.length > 0) process.exit(1);
console.log(`Checked ${examples.size - 1} examples of the guides.`);
