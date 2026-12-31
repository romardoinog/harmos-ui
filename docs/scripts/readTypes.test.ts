import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getJoinedType, getLook, getTypeText, readDocs } from "./readTypes";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// The code tells the packages apart by the path of a file, so the folders carry their names.
const PROPS = "@romardoinog/harmos-ui/props.d.ts";
const TABLE = "@romardoinog/harmos-ui-data-table/types.d.ts";
// The compiler reads the real path of a package of the workspace.
const WORKSPACE_TABLE = "packages/harmos-ui-data-table/dist/types.d.ts";
// The same types in the components package, installed and in the workspace.
const COMPONENTS_TYPES = "@romardoinog/harmos-ui/types.d.ts";
const WORKSPACE_COMPONENTS_TYPES = "packages/harmos-ui/dist/types.d.ts";
// A folder that is named like the data table, but is not its built folder.
const OUTSIDE_TABLE = "packages/harmos-ui-data-table/other/types.d.ts";

const TABLE_TYPES = `
export type Density =
  | "compact"
  /** More room. */
  | "comfortable";
export interface SortItem { field: string }
export type SortModel = ReadonlyArray<SortItem>;
export interface TableProps {
  sortModel?: SortModel;
  density?: Density;
  style?: {
    /** The colour. */
    color: string;
  };
  getRowId?<R>(row: R, index: number): string;
  select?(id: string): void;
  paging?: { page: number };
}
`;

const FILES: Readonly<Record<string, string>> = {
  [PROPS]: `
type JSXElementConstructor<P> = (props: P) => null;
interface ReactElement<P = unknown, T = string | JSXElementConstructor<any>> { props: P; type: T }
type Content = string | number | { html: string };
export interface Props {
  /**
   * The size of the
   *   control.
   */
  size?: "small" | "large";
  columns?: 2 | 3;
  label?: string;
  value?: string | null;
  tone?: "warm" | "cold" | null;
  onClose?: () => void;
  multiline?: true;
  sticky?: false;
  disabled?: boolean;
  content: Content;
  icon?: ReactElement<unknown, string | JSXElementConstructor<any>>;
  kind?: "only";
}
export interface Exclusive {
  value?: string | null;
  onPick?: (value: string) => void;
  side?: "tiny" | "huge";
}
export interface Multiple {
  value?: readonly number[];
  onPick?: (values: readonly number[]) => void;
  side?: "tiny" | "huge";
}
`,
  [TABLE]: TABLE_TYPES,
  [WORKSPACE_TABLE]: TABLE_TYPES,
  [COMPONENTS_TYPES]: TABLE_TYPES,
  [WORKSPACE_COMPONENTS_TYPES]: TABLE_TYPES,
  [OUTSIDE_TABLE]: TABLE_TYPES,
};

let folder = "";
let program: ts.Program;
let checker: ts.TypeChecker;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "read-types-"));
  const paths = Object.entries(FILES).map(([name, text]) => {
    const path = join(folder, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    return path;
  });
  program = ts.createProgram(paths, {
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts"],
    strict: true,
    types: [],
  });
  checker = program.getTypeChecker();
});

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

/** Returns a member of an exported interface of a fixture file. */
function getMember(file: string, type: string, member: string): ts.Symbol {
  const source = program.getSourceFile(join(folder, file));
  const module = source && checker.getSymbolAtLocation(source);
  const exported = module
    ? checker.getExportsOfModule(module).find(({ name }) => name === type)
    : undefined;
  const found =
    exported && checker.getDeclaredTypeOfSymbol(exported).getProperty(member);
  if (found == null) throw new Error(`No ${type}.${member} in ${file}`);
  return found;
}

describe("readDocs", () => {
  it("puts the comment above a member on one line", () => {
    expect(readDocs(checker, getMember(PROPS, "Props", "size"))).toBe(
      "The size of the control.",
    );
  });

  it("returns an empty text for a member without a comment", () => {
    expect(readDocs(checker, getMember(PROPS, "Props", "label"))).toBe("");
  });
});

describe("getTypeText", () => {
  it.each([
    ["size", '"small" | "large"'],
    ["columns", "2 | 3"],
    ["label", "string"],
    ["value", "string | null"],
    ["tone", '"warm" | "cold" | null'],
    ["onClose", "() => void"],
    ["multiline", "boolean"],
    ["sticky", "boolean"],
    ["disabled", "boolean"],
    ["content", "Content"],
    ["icon", "ReactElement"],
  ])("shows the type of %s as %s", (member, text) => {
    expect(getTypeText(checker, getMember(PROPS, "Props", member))).toBe(text);
  });

  it.each([
    ["sortModel", "SortModel"],
    ["density", '"compact" | "comfortable"'],
    ["style", "{ color: string; }"],
    ["getRowId", "<R>(row: R, index: number) => string"],
    ["select", "(id: string) => void"],
  ])("shows the data table member %s as %s", (member, text) => {
    const symbol = getMember(TABLE, "TableProps", member);

    expect(getTypeText(checker, symbol)).toBe(text);
  });

  // Only the written text has no `;` here. The compiler's own text is `{ page: number; }`.
  it.each([TABLE, WORKSPACE_TABLE])(
    "shows an object type of %s as the package writes it",
    (file) => {
      const symbol = getMember(file, "TableProps", "paging");

      expect(getTypeText(checker, symbol)).toBe("{ page: number }");
    },
  );

  // The written text is for the installed and the built files of the data table only.
  it.each([COMPONENTS_TYPES, WORKSPACE_COMPONENTS_TYPES, OUTSIDE_TABLE])(
    "shows an object type of %s as the compiler writes it",
    (file) => {
      const symbol = getMember(file, "TableProps", "paging");

      expect(getTypeText(checker, symbol)).toBe("{ page: number; }");
    },
  );
});

describe("getJoinedType", () => {
  it.each([
    ["side", '"tiny" | "huge"'],
    ["value", "string | null | readonly number[]"],
    [
      "onPick",
      "((value: string) => void) | ((values: readonly number[]) => void)",
    ],
  ])("joins the two types of %s to %s", (member, text) => {
    const variants = [
      getMember(PROPS, "Exclusive", member),
      getMember(PROPS, "Multiple", member),
    ];

    expect(getJoinedType(checker, variants)).toBe(text);
  });
});

describe("getLook", () => {
  it("gives the name and the values of a prop with several fixed values", () => {
    expect(getLook(checker, getMember(PROPS, "Props", "size"))).toEqual({
      name: "size",
      values: ['"small"', '"large"'],
    });
  });

  it.each(["kind", "label", "disabled"])("gives no look for %s", (member) => {
    expect(getLook(checker, getMember(PROPS, "Props", member))).toBeNull();
  });
});
