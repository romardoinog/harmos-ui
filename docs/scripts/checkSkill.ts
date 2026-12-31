import ts from "typescript";

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/*
 * Compares the skill with the packages that this repo installs. In the hand-written `SKILL.md`, it
 * fails if a link, a file, an import path, an export or a prop in the text does not exist, or if a code
 * sample does not compile. In the generated files of `references/`, it checks only the links, the paths and
 * the `tsx` blocks with an `export` line. The other names there can be column options or names of the app.
 */

const ROOT = join(import.meta.dirname, "..");
const SKILL_FOLDER = join(ROOT, "../skills/harmos-ui");
/** The folder of the installed packages. */
const PACKAGES = join(ROOT, "node_modules/@romardoinog");
const SCOPE = "@romardoinog";
/** The packages in the order in which a code sample takes a name from them. */
const NAMES = ["harmos-ui", "harmos-ui-data-table"];
/** Words in backticks that look like a prop and belong to another tool. */
const OTHER_WORDS = new Set(["outline"]);
/** Names that a code sample takes from the app, also if a package exports the same name. `Link` is the one of the router. */
const APP_NAMES = ["Link", "theme"];

/** A piece of a Markdown file and the line it starts on. */
interface Piece {
  /** Path in the folder of the skill, for example `references/examples.md`. */
  file: string;
  text: string;
  line: number;
}

interface Block extends Piece {
  language: string;
}

interface Sample extends Piece {
  /** The lines that stand before the text of the sample in the compiled file. */
  header: string;
  footer: string;
}

const errors: Array<string> = [];
/** Keeps an error, so that one run shows the errors of all files. */
function report(file: string, line: number, message: string) {
  errors.push(`${file}:${line} ${message}`);
}

/** Splits a Markdown file of the skill into the lines of prose and the code blocks. */
function readMarkdown(file: string) {
  const prose: Array<Piece> = [];
  const blocks: Array<Block> = [];
  let block: Block | null = null;
  const lines = readFileSync(join(SKILL_FOLDER, file), "utf8").split("\n");
  for (const [index, text] of lines.entries()) {
    const fence = /^\s*```(\w*)/.exec(text);
    if (fence == null) {
      if (block == null) prose.push({ file, text, line: index + 1 });
      else block.text += `${text}\n`;
    } else if (block == null) {
      block = { file, text: "", line: index + 2, language: fence[1] ?? "" };
    } else {
      blocks.push(block);
      block = null;
    }
  }
  return { prose, blocks };
}

/** Tells if `exports` of a package has the subpath, by its own key or by a pattern such as `./*`. */
function hasExport(
  folder: string,
  subpath: string,
  exports: Readonly<Record<string, string | Readonly<Record<string, string>>>>,
): boolean {
  if (subpath in exports) return true;
  return Object.entries(exports).some(([key, target]) => {
    const [start = "", end] = key.split("*");
    if (end == null || !subpath.startsWith(start) || !subpath.endsWith(end)) {
      return false;
    }
    const part = subpath.slice(start.length, subpath.length - end.length);
    const file = typeof target === "string" ? target : target.default;
    return file != null && existsSync(join(folder, file.replaceAll("*", part)));
  });
}

/** Checks each path that starts with the scope: a file in `node_modules`, or a package with its subpath. */
function checkPaths({ file, text, line }: Piece) {
  const paths = text.matchAll(
    /(node_modules\/)?@romardoinog\/([\w-]+)(?:\/([\w./-]+))?/g,
  );
  for (const [path, isFile, name = "", rest] of paths) {
    const manifest = join(PACKAGES, name, "package.json");
    if (!existsSync(manifest)) {
      report(file, line, `names a package that is not installed: ${path}`);
      continue;
    }
    if (rest == null) continue;
    const { exports } = JSON.parse(readFileSync(manifest, "utf8")) as {
      exports: Parameters<typeof hasExport>[2];
    };
    const exists = isFile
      ? existsSync(join(PACKAGES, name, rest))
      : hasExport(join(PACKAGES, name), `./${rest}`, exports);
    if (!exists) {
      report(file, line, `names a path that does not exist: ${path}`);
    }
  }
}

/** Checks each link to a file. Its target is relative to the folder of the file that holds the link. */
function checkLinks({ file, text, line }: Piece) {
  for (const [, target = ""] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|#)/.test(target)) continue;
    const [path = ""] = target.split("#");
    if (!existsSync(join(SKILL_FOLDER, dirname(file), path))) {
      report(file, line, `links to a file that does not exist: ${target}`);
    }
  }
}

/** Closes a sample such as `<Button render={…}>`, which shows only the opening tag. */
function closeTag(code: string): string {
  const tag = /^<(\w+)/.exec(code)?.[1];
  return code.endsWith("/>") || code.endsWith(`</${tag}>`)
    ? code
    : `${code}{null}</${tag}>`;
}

/**
 * Turns a code sample into a module. Code with an import compiles as written. Other code takes its names
 * from the packages, and JSX alone goes into a fragment.
 */
function toSample(
  piece: Piece,
  exported: ReadonlyArray<ReadonlySet<string>>,
): Sample {
  const { text } = piece;
  if (/^import /m.test(text)) return { ...piece, header: "", footer: "" };
  const words = new Set(text.match(/\b[A-Za-z]\w*\b/g));
  const declared = [
    ...text.matchAll(/\b(?:const|let|function|class|type|interface) (\w+)/g),
  ].map(([, name = ""]) => name);
  const taken = new Set([...APP_NAMES, ...declared]);
  const imports = NAMES.map((name, index) => {
    const names = [...words].filter(
      (word) =>
        /^([A-Z]|(use|create)[A-Z])/.test(word) &&
        exported[index]?.has(word) &&
        !taken.has(word),
    );
    for (const word of names) taken.add(word);
    return `import { ${names.join(", ")} } from "${SCOPE}/${name}";`;
  });
  const stubs = APP_NAMES.filter((name) => !declared.includes(name)).map(
    (name) => `declare const ${name}: any;`,
  );
  const isJsx = /^(\s*\/\/.*\n|\s)*</.test(text);
  const lines = [...imports, ...stubs];
  if (isJsx) lines.push("export const sample = <>");
  const header = `${lines.join("\n")}\n`;
  return { ...piece, header, footer: isJsx ? "\n</>;" : "" };
}

/** Checks the paths on each line of a code block. */
function checkBlockPaths({ file, text: code, line }: Block) {
  for (const [index, text] of code.split("\n").entries()) {
    checkPaths({ file, text, line: line + index });
  }
}

const OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  types: [],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
};

/** Compiles files that exist only in memory. Their place is the root of this repo, so they find its packages. */
function compile(files: ReadonlyMap<string, string>): ts.Program {
  const host = ts.createCompilerHost(OPTIONS);
  const { fileExists, readFile, getSourceFile } = host;
  host.getCurrentDirectory = () => ROOT;
  host.fileExists = (path) => files.has(path) || fileExists(path);
  host.readFile = (path) => files.get(path) ?? readFile(path);
  host.getSourceFile = (path, target, ...rest) => {
    const text = files.get(path);
    return text == null
      ? getSourceFile(path, target, ...rest)
      : ts.createSourceFile(path, text, target);
  };
  return ts.createProgram([...files.keys()], OPTIONS, host);
}

/** Returns the props of a type. For a union, it returns the props of every member. */
function readProps(checker: ts.TypeChecker, type: ts.Type): Array<string> {
  const members = type.isUnion() ? type.types : [type];
  return members.flatMap((member) =>
    checker.getPropertiesOfType(member).map((prop) => prop.name),
  );
}

/** Reads the exports of both packages, and the props of each export that is a component. */
function readPackages() {
  const path = join(ROOT, "__skill-exports.ts");
  const text = NAMES.map(
    (name, index) =>
      `import * as p${index} from "${SCOPE}/${name}"; p${index};`,
  ).join("\n");
  const program = compile(new Map([[path, text]]));
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(path);
  const exported: Array<ReadonlySet<string>> = [];
  const props = new Map<string, ReadonlySet<string>>();
  for (const statement of source?.statements ?? []) {
    if (!ts.isImportDeclaration(statement)) continue;
    const module = checker.getSymbolAtLocation(statement.moduleSpecifier);
    const symbols = module == null ? [] : checker.getExportsOfModule(module);
    exported.push(new Set(symbols.map((symbol) => symbol.name)));
    for (const symbol of symbols) {
      if (!/^[A-Z]/.test(symbol.name)) continue;
      const type = checker.getTypeOfSymbolAtLocation(symbol, statement);
      const names = type
        .getCallSignatures()
        .flatMap(({ parameters: [first] }) =>
          first == null
            ? []
            : readProps(
                checker,
                checker.getTypeOfSymbolAtLocation(first, statement),
              ),
        );
      if (names.length > 0) props.set(symbol.name, new Set(names));
    }
  }
  return { exported, props };
}

const { exported, props } = readPackages();
if (
  exported.length !== NAMES.length ||
  exported.some(({ size }) => size === 0)
) {
  console.error(`The packages in ${PACKAGES} have no types. Install them.`);
  process.exit(1);
}
const allProps = new Set([...props.values()].flatMap((names) => [...names]));

let nameCount = 0;
const samples: Array<Sample> = [];

/** Checks the code in backticks on a line of `SKILL.md`: an export, a prop, or a sample such as `<Button …>`. */
function checkNames(piece: Piece) {
  const { file, line } = piece;
  for (const [, code = ""] of piece.text.matchAll(/`([^`]+)`/g)) {
    if (/^<[A-Z]/.test(code)) {
      samples.push(toSample({ ...piece, text: closeTag(code) }, exported));
    } else if (/^([A-Z][a-z]\w*|(use|create)[A-Z]\w*)$/.test(code)) {
      nameCount += 1;
      if (!exported.some((names) => names.has(code))) {
        report(file, line, `names an export that does not exist: ${code}`);
      }
    } else if (/^[a-z][a-zA-Z]*$/.test(code) && !OTHER_WORDS.has(code)) {
      nameCount += 1;
      if (!allProps.has(code)) {
        report(file, line, `names a prop that no component has: ${code}`);
      }
    }
  }
  // A list such as "`spacing` and `flexWrap` of `Stack`" names the component that has the props.
  const owners = piece.text.matchAll(
    /((?:`[a-z]\w*`(?:, | and )?)+) of (?:an? )?`([A-Z]\w*)`/g,
  );
  for (const [, list = "", owner = ""] of owners) {
    for (const [, prop = ""] of list.matchAll(/`(\w+)`/g)) {
      if (props.get(owner)?.has(prop)) continue;
      report(file, line, `names a prop that ${owner} does not have: ${prop}`);
    }
  }
}

const references = readdirSync(join(SKILL_FOLDER, "references"))
  .filter((name) => name.endsWith(".md"))
  .sort();
for (const file of [
  "SKILL.md",
  ...references.map((name) => `references/${name}`),
]) {
  // The build writes the references from other repos. A name in backticks there can be a column option, and a
  // block without an `export` line is a fragment with names of the app. So only `SKILL.md` gets these two checks.
  const isSkill = file === "SKILL.md";
  const { prose, blocks } = readMarkdown(file);
  for (const piece of prose) {
    checkPaths(piece);
    checkLinks(piece);
    if (isSkill) checkNames(piece);
  }
  for (const block of blocks) {
    checkBlockPaths(block);
    if (block.language !== "tsx") continue;
    if (isSkill || /^export\b/m.test(block.text)) {
      samples.push(toSample(block, exported));
    }
  }
}

const files = new Map(
  samples.map(({ header, text, footer }, index) => [
    join(ROOT, `__skill-sample-${index}.tsx`),
    `${header}${text}${footer}`,
  ]),
);
const program = compile(files);
for (const [index, path] of [...files.keys()].entries()) {
  const sample = samples[index];
  const source = program.getSourceFile(path);
  if (sample == null || source == null) continue;
  const headerLines = sample.header.split("\n").length - 1;
  for (const { start = 0, messageText } of ts.getPreEmitDiagnostics(
    program,
    source,
  )) {
    const { line } = source.getLineAndCharacterOfPosition(start);
    report(
      sample.file,
      sample.line + Math.max(0, line - headerLines),
      ts.flattenDiagnosticMessageText(messageText, " "),
    );
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `Checked ${nameCount} names and ${samples.length} code samples of SKILL.md and ${references.length} reference files.`,
);
