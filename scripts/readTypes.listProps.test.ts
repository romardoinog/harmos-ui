import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { listProps } from "./readTypes";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// A file of a package holds own props. Every other file stands for the types of React.
const COMPONENTS = "@romardoinog/harmos-ui/components.d.ts";

const FILES: Readonly<Record<string, string>> = {
  "react/index.d.ts": `
export interface HTMLAttributes { title?: string }
export interface ButtonHTMLAttributes extends HTMLAttributes { onChange?: (event: number) => void }
export interface AnchorHTMLAttributes { href?: string }
export interface InputHTMLAttributes { onChange?: (event: number) => void }
export interface TextareaHTMLAttributes { onChange?: (event: bigint) => void }
`,
  [COMPONENTS]: `
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "../../react/index";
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
  program = ts.createProgram([join(folder, COMPONENTS)], {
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
function listPropsOf(component: string) {
  const source = program.getSourceFile(join(folder, COMPONENTS));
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

describe("listProps", () => {
  it("keeps the own props and leaves out the native and the deprecated ones", () => {
    const list = listPropsOf("Button");

    expect(getNames(list)).toEqual(["classes", "label"]);
    expect(
      Object.fromEntries(
        list.own.map((prop) => [prop.symbol.name, prop.isRequired]),
      ),
    ).toEqual({ classes: false, label: true });
    expect([...list.parts].sort()).toEqual(["icon", "root"]);
  });

  it.each([
    ["Button", "button"],
    ["Link", "a"],
    ["Box", "html"],
  ])("names the native element of %s as %s", (component, tag) => {
    expect(listPropsOf(component).elements).toEqual([
      { tag, switchProp: null, switchValue: false, onlyProps: [] },
    ]);
  });

  it("gives no element and no part to a component with own props only", () => {
    const list = listPropsOf("Portal");

    expect(list.elements).toEqual([]);
    expect(list.parts).toEqual([]);
  });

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
