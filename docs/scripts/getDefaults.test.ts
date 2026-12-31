import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getDefaults } from "./getDefaults";

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TYPES = `
export declare function InParameter(props: object): null;
export declare function Themed(props: object): null;
export declare function Rest(props: object): null;
export declare function Named(props: object): null;
export declare function Computed(props: object): null;
export declare function Missing(props: object): null;
export declare const Wrapped: (props: object) => null;
`;

// The JavaScript file that a package ships beside its type file.
const CODE = `
export function InParameter({ size = "medium", count = 2, open = true, closed = false, label }) {
  return null;
}
export function Themed(inProps) {
  const props = useThemeProps({ name: "Themed", props: inProps });
  const { color = "primary" } = props;
  const { dense = true } = useThemeProps(inProps);
  const { skipped = 1 } = readOptions();
  return null;
}
export function Rest({ variant = "text", ...other }) {
  const { wrap = false } = other;
  return null;
}
export function Named({ "aria-label": ariaLabel = "Close", title: heading = "Untitled" }) {
  return null;
}
export function Computed({ id = useId(), items = [], end = LIMIT, hint = \`none\`, role = "menu" }) {
  return null;
}
export const Wrapped = ({ size = "large" }) => null;
`;

let folder = "";
let checker: ts.TypeChecker;
let exported: ReadonlyArray<ts.Symbol>;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "get-defaults-"));
  const types = join(folder, "components.d.ts");
  writeFileSync(types, TYPES);
  writeFileSync(join(folder, "components.js"), CODE);
  const program = ts.createProgram([types], {
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts"],
    types: [],
  });
  checker = program.getTypeChecker();
  const source = program.getSourceFile(types);
  const module = source && checker.getSymbolAtLocation(source);
  exported = module ? checker.getExportsOfModule(module) : [];
});

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

function getDefaultsOf(component: string): ReadonlyMap<string, string> {
  const symbol = exported.find(({ name }) => name === component);
  if (symbol == null) throw new Error(`No component ${component}`);
  return getDefaults(symbol);
}

describe("getDefaults", () => {
  it.each([
    [
      "the parameter",
      "InParameter",
      [
        ["size", '"medium"'],
        ["count", "2"],
        ["open", "true"],
        ["closed", "false"],
      ],
    ],
    [
      "the props of the theme",
      "Themed",
      [
        ["color", '"primary"'],
        ["dense", "true"],
      ],
    ],
    [
      "a second destructure of the rest variable",
      "Rest",
      [
        ["variant", '"text"'],
        ["wrap", "false"],
      ],
    ],
    [
      "a quoted name and a renamed prop",
      "Named",
      [
        ["aria-label", '"Close"'],
        ["title", '"Untitled"'],
      ],
    ],
  ] satisfies Array<[string, string, Array<[string, string]>]>)(
    "reads the defaults from %s",
    (_source, component, entries) => {
      expect(getDefaultsOf(component)).toEqual(new Map(entries));
    },
  );

  it("skips a default that the code computes", () => {
    expect(getDefaultsOf("Computed")).toEqual(new Map([["role", '"menu"']]));
  });

  it.each([
    ["a component whose code is not in the file", "Missing"],
    ["a component that is not a function declaration", "Wrapped"],
  ])("gives no default for %s", (_case, component) => {
    expect(getDefaultsOf(component)).toEqual(new Map());
  });
});
