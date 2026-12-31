import ts from "typescript";

import packageJson from "../package.json" with { type: "json" };

import { readFileSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * Type-checks the code in the guides, which agents and people copy into their apps. It compiles each
 * complete `tsx` block against the source of this repo, and not against a published version. The
 * blocks stay in memory, so the run writes no file.
 */

const ROOT = join(import.meta.dirname, "..");
const GUIDES = ["AGENTS.md", "EXAMPLES.md"] as const;

/** One `tsx` block of a guide. */
interface Example {
  guide: string;
  /** The line of the opening fence, from 1. */
  line: number;
  code: string;
}

/** Lists the `tsx` blocks of a guide. A block in a list is indented, so it is a part of a text. */
function listExamples(guide: string): ReadonlyArray<Example> {
  const lines = readFileSync(join(ROOT, guide), "utf8").split("\n");
  const examples: Array<Example> = [];
  let start: number | null = null;
  for (let i = 0, len = lines.length; i < len; i++) {
    if (start == null && lines[i] === "```tsx") start = i;
    else if (start != null && lines[i] === "```") {
      const code = lines.slice(start + 1, i).join("\n");
      examples.push({ guide, line: start + 1, code });
      start = null;
    }
  }
  return examples;
}

/** Maps each import path of the package to its source, from the built files that `exports` names. */
function getSourcePaths(): Record<string, Array<string>> {
  const paths: Record<string, Array<string>> = {};
  for (const [subpath, target] of Object.entries(packageJson.exports)) {
    if (typeof target === "string") continue;
    const source = target.default
      .replace("./dist/", "./src/")
      .replace(/\.js$/, "");
    paths[packageJson.name + subpath.slice(1)] = [source];
  }
  return paths;
}

function getOptions(): ts.CompilerOptions {
  const { config } = ts.readConfigFile(join(ROOT, "tsconfig.json"), (path) =>
    ts.sys.readFile(path),
  );
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
  // An example can show only a constant, which nothing uses there.
  return { ...options, noUnusedLocals: false, paths: getSourcePaths() };
}

/** Compiles the examples as files beside the guides, and returns every error with its place. */
function checkExamples(
  examples: ReadonlyMap<string, Example>,
): ReadonlyArray<string> {
  const options = getOptions();
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (path) => examples.has(path) || fileExists(path);
  host.readFile = (path) => examples.get(path)?.code ?? readFile(path);
  host.getSourceFile = (path, target, ...rest) => {
    const code = examples.get(path)?.code ?? null;
    if (code == null) return getSourceFile(path, target, ...rest);
    return ts.createSourceFile(path, code, target, true);
  };
  // The styles and the types of Vite reach the program through `src`, as in the type-check.
  const program = ts.createProgram([...examples.keys()], options, host);
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const { file, start = 0, messageText } = diagnostic;
    const text = ts.flattenDiagnosticMessageText(messageText, "\n");
    if (file == null) return text;
    const { line } = file.getLineAndCharacterOfPosition(start);
    const example = examples.get(file.fileName) ?? null;
    if (example == null) {
      return `${relative(ROOT, file.fileName)}:${line + 1} ${text}`;
    }
    // The code starts on the line after the fence.
    return `${example.guide}:${example.line + 1 + line} ${text}`;
  });
}

const examples = new Map<string, Example>();
for (const guide of GUIDES) {
  for (const example of listExamples(guide)) {
    // In `AGENTS.md`, a block without an import shows a part of a component and cannot compile alone.
    // Each block of `EXAMPLES.md` is complete, so a missing import there is an error.
    const isPart = !/^import /m.test(example.code);
    if (isPart && guide === "AGENTS.md") continue;
    examples.set(join(ROOT, `${guide}-${example.line}.tsx`), example);
  }
}
for (const guide of GUIDES) {
  if ([...examples.values()].some((example) => example.guide === guide)) {
    continue;
  }
  console.error(`${guide} has no example to check. Correct this script.`);
  process.exit(1);
}

const errors = checkExamples(examples);
for (const error of errors) console.error(error);
if (errors.length > 0) process.exit(1);
console.log(`Checked ${examples.size} examples of the guides.`);
