import ts from "typescript";

import {
  type Api,
  type ApiComponent,
  type ApiFunction,
  type ApiProp,
  type ApiType,
} from "../src/types/api.types";
import { type ComponentDoc, type DataTableDoc } from "../src/types/docs.types";
import { getBuiltWith } from "./getBuiltWith";
import { getDefaults } from "./getDefaults";
import { readExportedType } from "./readExportedType";
import { findWrongExports, findWrongNames, readPages } from "./readPages";
import { getJoinedType, getLook, listProps, readDocs } from "./readTypes";

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/*
 * Reads the props, defaults, parts and comments of every export of the installed packages and
 * writes them to `src/generated/api.ts`. The pages show this file, so they follow the code.
 */

const DATA_TABLE = "@romardoinog/harmos-ui-data-table";
const PACKAGES = ["@romardoinog/harmos-ui", DATA_TABLE] as const;
/** The types that the API tables of the data table pages read. */
const PAGE_TYPES = [
  "DataTableColumn",
  "DataTableApi",
  "DataTableEvents",
] as const;
/** The components that `createTheme` knows by another name than the one of their export. */
const THEME_NAMES: Readonly<Record<string, string>> = {
  SnackbarProvider: "Snackbar",
};
const OUTPUT = new URL("../src/generated/", import.meta.url);

/** An export of a package that a person can call or render. */
interface Export {
  name: string;
  packageName: string;
  symbol: ts.Symbol;
  signature: ts.Signature;
}

/** Returns the type file of an import. The import leads to the JavaScript file beside it. */
function getPath(specifier: string): string {
  const codeFile = fileURLToPath(import.meta.resolve(specifier));
  return codeFile.replace(/\.js$/, ".d.ts");
}

const entries = PACKAGES.map((name) => ({ name, file: getPath(name) }));
const themeFile = getPath("@romardoinog/harmos-ui/components");
const program = ts.createProgram(
  [...entries.map(({ file }) => file), themeFile],
  {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    types: [],
  },
);
const checker = program.getTypeChecker();

function getSymbols(file: string): ReadonlyArray<ts.Symbol> {
  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  if (module == null) throw new Error(`No exports found in ${file}`);
  return checker.getExportsOfModule(module);
}

/** Whether an export is a component: its name starts with a capital. */
function isComponentName(name: string): boolean {
  return /^[A-Z]/.test(name);
}

/** Returns the declared symbol behind a name that the entry only passes on. */
function resolveAlias(exported: ts.Symbol): ts.Symbol {
  const isAlias = (exported.flags & ts.SymbolFlags.Alias) !== 0;
  return isAlias ? checker.getAliasedSymbol(exported) : exported;
}

/** Lists the functions and components that a package exports. It skips the types. */
function listExports(packageName: string, file: string): ReadonlyArray<Export> {
  const found: Array<Export> = [];
  for (const exported of getSymbols(file)) {
    // A default export is called `default` in its own file, so the name comes from the entry.
    const symbol = resolveAlias(exported);
    if ((symbol.flags & ts.SymbolFlags.Value) === 0) continue;
    const [signature] = checker.getTypeOfSymbol(symbol).getCallSignatures();
    if (signature == null) continue;
    found.push({ name: exported.name, packageName, symbol, signature });
  }
  return found;
}

/** The names that `createTheme` knows: the keys of `ThemeComponents`. */
function getThemeNames(): ReadonlySet<string> {
  const registry = getSymbols(themeFile).find(
    ({ name }) => name === "ThemeComponents",
  );
  if (registry == null) throw new Error("ThemeComponents was not found.");
  const type = checker.getDeclaredTypeOfSymbol(registry);
  return new Set(type.getProperties().map(({ name }) => name));
}

/**
 * Returns the documented components that the code of a component imports. A data table component
 * gets none: it imports the core components by their package, not by a relative path.
 */
function readBuiltWith(
  { name, packageName, symbol }: Export,
  documented: ReadonlySet<string>,
): ReadonlyArray<string> {
  const declaration = symbol.valueDeclaration;
  if (packageName === DATA_TABLE || declaration == null) return [];
  // The package ships the code of a type file beside it.
  const typeFile = declaration.getSourceFile().fileName;
  const codeFile = typeFile.replace(/\.d\.ts$/, ".js");
  return getBuiltWith(readFileSync(codeFile, "utf8"), documented, name);
}

function getComponent(
  found: Export,
  themeNames: ReadonlySet<string>,
  documented: ReadonlySet<string>,
): ApiComponent {
  const { name, packageName, symbol, signature } = found;
  const themeName = THEME_NAMES[name] ?? name;
  const [parameter] = signature.getParameters();
  const { own, elements, parts } = listProps(checker, parameter ?? null);
  const defaults = getDefaults(symbol);
  const props = own.map(
    (prop): ApiProp => ({
      name: prop.symbol.name,
      type: getJoinedType(checker, prop.variants),
      isRequired: prop.isRequired,
      defaultValue: defaults.get(prop.symbol.name) ?? null,
      description: readDocs(checker, prop.symbol),
    }),
  );
  // The props that a person must pass come first, then the alphabet.
  props.sort(
    (a, b) =>
      Number(b.isRequired) - Number(a.isRequired) ||
      a.name.localeCompare(b.name),
  );
  return {
    name,
    description: readDocs(checker, symbol),
    packageName,
    props,
    elements,
    parts,
    looks: own
      .map((prop) => getLook(checker, prop.symbol))
      .filter((look) => look != null),
    themeName: themeNames.has(themeName) ? themeName : null,
    builtWith: readBuiltWith(found, documented),
  };
}

function getFunction({
  name,
  packageName,
  symbol,
  signature,
}: Export): ApiFunction {
  const text = checker.signatureToString(
    signature,
    undefined,
    ts.TypeFormatFlags.NoTruncation,
  );
  return {
    name,
    description: readDocs(checker, symbol),
    packageName,
    signature: `${name}${text}`,
  };
}

/** Reads the exported types of the data table with these names. It leaves out an unknown name. */
function getTypes(names: ReadonlyArray<string>): Record<string, ApiType> {
  const wanted = new Set(names);
  const found: Record<string, ApiType> = {};
  for (const exported of getSymbols(getPath(DATA_TABLE))) {
    const symbol = resolveAlias(exported);
    const isType =
      (symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias)) !==
      0;
    if (!isType || !wanted.has(symbol.name)) continue;
    found[symbol.name] = readExportedType(checker, symbol);
  }
  return found;
}

const [componentPages, dataTablePages] = await Promise.all([
  readPages<ComponentDoc>("components"),
  readPages<DataTableDoc>("data-table"),
]);
// A page also lists hooks, and "Built with" names only components.
const documented = new Set(
  componentPages.flatMap(({ api }) => api).filter(isComponentName),
);
const themeNames = getThemeNames();
const components: Record<string, ApiComponent> = {};
const functions: Record<string, ApiFunction> = {};
for (const { name, file } of entries) {
  for (const found of listExports(name, file)) {
    if (!isComponentName(found.name)) {
      functions[found.name] = getFunction(found);
    } else if (components[found.name] == null) {
      components[found.name] = getComponent(found, themeNames, documented);
    } else {
      // Both packages have a `Toolbar`. The theme knows only the first one.
      const key = `${name}/${found.name}`;
      components[key] = getComponent(found, new Set(), documented);
    }
  }
}

const types = getTypes([
  ...PAGE_TYPES,
  ...dataTablePages.flatMap((page) => page.types ?? []),
]);
const api: Api = { components, functions, types };
const knownThemeNames = new Set(
  Object.values(components).map(({ themeName }) => themeName),
);
const wrongNames = [
  ...PAGE_TYPES.filter((name) => types[name] == null).map(
    (name) => `The data table has no exported type "${name}".`,
  ),
  ...[...themeNames]
    .filter((name) => !knownThemeNames.has(name))
    .map(
      (name) =>
        `No component has the theme name "${name}". Add it to THEME_NAMES in scripts/generateApi.ts.`,
    ),
  ...findWrongExports([...componentPages, ...dataTablePages], api),
  ...findWrongNames(dataTablePages, api),
];
if (wrongNames.length > 0) {
  console.error(wrongNames.join("\n"));
  process.exit(1);
}

mkdirSync(OUTPUT, { recursive: true });
// A `.ts` file, so the type-check compares the data with the type that the pages use.
writeFileSync(
  new URL("api.ts", OUTPUT),
  `import { type Api } from "../types/api.types";

export const API: Api = ${JSON.stringify(api)};
`,
);
console.log(
  `Read ${Object.keys(components).length} components, ${Object.keys(functions).length} functions and ${Object.keys(types).length} types.`,
);
