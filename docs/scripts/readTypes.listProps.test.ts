import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { listProps, readDocs } from "./readTypes";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// A file of a package holds own props. Every other file stands for the types of React.
const COMPONENTS = "@romardoinog/harmos-ui/components.d.ts";
// The compiler reads the real path of a package of the workspace.
const WORKSPACE_COMPONENTS = "packages/harmos-ui/dist/components.d.ts";
/** A component whose props come from Base UI. */
const DIALOG = "@romardoinog/harmos-ui/dialog.d.ts";
// The clone itself is in a folder `packages/harmos-ui`, so the path of each of its files holds it.
const CLONE = "packages/harmos-ui";
const CLONED_COMPONENTS = `${CLONE}/${WORKSPACE_COMPONENTS}`;
/** A file of the clone outside the package. It stands for the types of React too. */
const CLONED_ELEMENT = `${CLONE}/vendor/element.d.ts`;

const ELEMENT_TYPES = `
export interface HTMLAttributes { title?: string }
export interface ButtonHTMLAttributes extends HTMLAttributes {
  onChange?: (event: number) => void;
  /** Defines a value that labels the element. */
  "aria-label"?: string;
  /** Defines a value that labels the element. */
  "aria-labelledby"?: string;
}
export interface AnchorHTMLAttributes { href?: string }
export interface InputHTMLAttributes { onChange?: (event: number) => void }
export interface TextareaHTMLAttributes { onChange?: (event: bigint) => void }
`;

/** Returns the components fixture. `react` is the path from its folder to the types of React. */
function getComponentsText(react: string): string {
  return `
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "${react}";
export interface ButtonProps extends ButtonHTMLAttributes {
  label: string;
  /** @deprecated Use \`label\`. */
  text?: string;
  /** Deprecated: the theme sets it. */
  caption?: string;
  classes?: { root?: string; icon?: string };
}
export declare function Button(props: ButtonProps): null;
export declare function Link(props: AnchorHTMLAttributes & { underline?: boolean }): null;
export interface BoxProps extends HTMLAttributes { gap?: number }
export declare function Box(props: BoxProps): null;
export declare function Portal(props: { container?: string }): null;
export interface OneLine extends InputHTMLAttributes {
  multiline?: false;
  label?: string;
  startIcon?: string;
  minRows?: never;
}
export interface MultiLine extends TextareaHTMLAttributes {
  multiline: true;
  label?: string;
  minRows?: number;
}
export declare function TextField(props: OneLine | MultiLine): null;
export interface AsButton extends ButtonHTMLAttributes { pressed?: string }
export interface AsLink extends AnchorHTMLAttributes { visited?: string }
export declare function Broken(props: AsButton | AsLink): null;
export declare function NoProps(): null;
export interface IconBaseProps extends ButtonHTMLAttributes { color?: string }
export type IconName =
  | {
      /** The name of the button. */
      "aria-label": string;
    }
  | {
      /** The id of the element that names the button. */
      "aria-labelledby": string;
    };
export type IconProps = IconName & IconBaseProps;
export declare function Icon(props: IconProps): null;
export type ChoiceProps =
  | { multiple: true; max: number; value: string }
  | { multiple?: false; value: string };
export declare function Choice(props: ChoiceProps): null;
`;
}

const FILES: Readonly<Record<string, string>> = {
  "react/index.d.ts": ELEMENT_TYPES,
  [COMPONENTS]: getComponentsText("../../react/index"),
  [WORKSPACE_COMPONENTS]: getComponentsText("../../../react/index"),
  [CLONED_ELEMENT]: ELEMENT_TYPES,
  [CLONED_COMPONENTS]: getComponentsText("../../../vendor/element"),
  "@base-ui/react/index.d.ts": `
export interface DialogRootProps { open?: boolean }
`,
  [DIALOG]: `
import type { DialogRootProps } from "../../@base-ui/react/index";
export declare function Dialog(props: DialogRootProps): null;
`,
};

let folder = "";
let program: ts.Program;
let checker: ts.TypeChecker;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "list-props-"));
  for (const [name, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(folder, name)), { recursive: true });
    writeFileSync(join(folder, name), text);
  }
  const names = [COMPONENTS, WORKSPACE_COMPONENTS, CLONED_COMPONENTS, DIALOG];
  const roots = names.map((name) => join(folder, name));
  program = ts.createProgram(roots, {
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

/** Lists the props of a component of the fixture, as the generator does. */
function listPropsOf(component: string, file = COMPONENTS) {
  const source = program.getSourceFile(join(folder, file));
  const module = source && checker.getSymbolAtLocation(source);
  const exported = module
    ? checker.getExportsOfModule(module).find(({ name }) => name === component)
    : undefined;
  if (exported == null) throw new Error(`No component ${component}`);
  const [signature] = checker.getTypeOfSymbol(exported).getCallSignatures();
  const parameter = signature?.getParameters()[0];
  return listProps(checker, parameter ?? null);
}

function getNames({ own }: ReturnType<typeof listProps>): Array<string> {
  return own.map(({ symbol }) => symbol.name).sort();
}

/** Maps the name of each own prop to its required mark. */
function getRequired({ own }: ReturnType<typeof listProps>) {
  return Object.fromEntries(
    own.map(({ symbol, isRequired }) => [symbol.name, isRequired]),
  );
}

describe("listProps", () => {
  it.each([COMPONENTS, WORKSPACE_COMPONENTS])(
    "keeps the own props of %s and leaves out the native and the deprecated ones",
    (file) => {
      const list = listPropsOf("Button", file);

      expect(getNames(list)).toEqual(["classes", "label"]);
      expect(
        Object.fromEntries(
          list.own.map((prop) => [prop.symbol.name, prop.isRequired]),
        ),
      ).toEqual({ classes: false, label: true });
      expect([...list.parts].sort()).toEqual(["icon", "root"]);
    },
  );

  describe.each([COMPONENTS, WORKSPACE_COMPONENTS])("in %s", (file) => {
    it.each([
      ["Button", "button"],
      ["Link", "a"],
      ["Box", "html"],
    ])("names the native element of %s as %s", (component, tag) => {
      expect(listPropsOf(component, file).elements).toEqual([
        { tag, switchProp: null, switchValue: false, onlyProps: [] },
      ]);
    });
  });

  it("counts a prop of a file outside the built folder as a prop of the element", () => {
    const list = listPropsOf("Button", CLONED_COMPONENTS);

    expect(getNames(list)).toEqual(["classes", "label"]);
    expect(list.elements).toEqual([
      { tag: "button", switchProp: null, switchValue: false, onlyProps: [] },
    ]);
  });

  it("keeps a prop that Base UI declares as an own prop", () => {
    const list = listPropsOf("Dialog", DIALOG);

    expect(getNames(list)).toEqual(["open"]);
    expect(list.elements).toEqual([]);
  });

  it.each([COMPONENTS, WORKSPACE_COMPONENTS])(
    "gives no element and no part to a component of %s with own props only",
    (file) => {
      const list = listPropsOf("Portal", file);

      expect(list.elements).toEqual([]);
      expect(list.parts).toEqual([]);
    },
  );

  it("gives two elements with their own props for a union with a switch prop", () => {
    const { elements } = listPropsOf("TextField");

    expect(elements).toHaveLength(2);
    expect(elements).toContainEqual({
      tag: "input",
      switchProp: "multiline",
      switchValue: false,
      onlyProps: ["startIcon"],
    });
    expect(elements).toContainEqual({
      tag: "textarea",
      switchProp: "multiline",
      switchValue: true,
      onlyProps: ["minRows"],
    });
  });

  it("lists each prop of both sets once, with onChange of the native elements", () => {
    const list = listPropsOf("TextField");

    expect(getNames(list)).toEqual([
      "label",
      "minRows",
      "multiline",
      "onChange",
      "startIcon",
    ]);
    const multiline = list.own.find(
      ({ symbol }) => symbol.name === "multiline",
    );
    // It is required in one set and optional in the other.
    expect(multiline?.isRequired).toBe(false);
    expect(multiline?.variants).toHaveLength(2);
  });

  it("marks neither prop of a one of two union as required", () => {
    const list = listPropsOf("Icon");

    expect(getNames(list)).toEqual(["aria-label", "aria-labelledby", "color"]);
    expect(getRequired(list)).toMatchObject({
      "aria-label": false,
      "aria-labelledby": false,
    });
  });

  it("marks a prop that one member of the union lacks or leaves optional as not required", () => {
    expect(getRequired(listPropsOf("Choice"))).toMatchObject({
      max: false,
      multiple: false,
    });
  });

  it("keeps the mark of a prop that every member of the union requires", () => {
    expect(getRequired(listPropsOf("Choice"))).toMatchObject({ value: true });
  });

  it.each([
    ["aria-label", "The name of the button."],
    ["aria-labelledby", "The id of the element that names the button."],
  ])("describes %s with the comment of the package only", (name, docs) => {
    const { own } = listPropsOf("Icon");
    const prop = own.find(({ symbol }) => symbol.name === name);
    if (prop == null) throw new Error(`No own prop ${name}`);

    expect(readDocs(checker, prop.symbol)).toBe(docs);
  });

  it("stops with an error for two elements without a prop that picks one", () => {
    expect(() => listPropsOf("Broken")).toThrow(
      "takes different elements. Each member of the union needs an element and a boolean prop that picks it.",
    );
  });

  it("gives empty lists for a component without a parameter", () => {
    expect(listPropsOf("NoProps")).toEqual({
      own: [],
      elements: [],
      parts: [],
    });
  });
});
