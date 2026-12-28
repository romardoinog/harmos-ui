import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { readExportedType } from "./readExportedType";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The compiler writes a type file with an indent of 4 spaces.
const TYPES = `
export interface Base {
    /** The id. */
    id: string;
}
/** A column of the table. */
export interface Column extends Base {
    /** The width. */
    width?: number;
}
export interface Api {
    history: {
        /** Takes a step back. */
        undo(): void;
        redo?(): void;
    };
    state: { page: number };
}
/** A rule or a group. */
export declare type Rule =
    | {
        field: string;
    }
    | {
        group: string;
    };
export declare type Names = ReadonlyArray<string>;
`;

let folder = "";
let checker: ts.TypeChecker;
let exported: ReadonlyArray<ts.Symbol>;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "read-exported-type-"));
  // The code lists only the members that a file of the packages declares.
  const packageFolder = join(folder, "@romardoinog/harmos-ui-data-table");
  mkdirSync(packageFolder, { recursive: true });
  const file = join(packageFolder, "types.d.ts");
  writeFileSync(file, TYPES);
  const program = ts.createProgram([file], {
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts"],
    strict: true,
    types: [],
  });
  checker = program.getTypeChecker();
  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  exported = module ? checker.getExportsOfModule(module) : [];
});

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

function read(typeName: string) {
  const symbol = exported.find(({ name }) => name === typeName);
  if (symbol == null) throw new Error(`No type ${typeName}`);
  return readExportedType(checker, symbol);
}

describe("readExportedType", () => {
  it("lists the own and the inherited members of an interface, with no code", () => {
    const type = read("Column");

    expect(type.name).toBe("Column");
    expect(type.description).toBe("A column of the table.");
    expect(type.code).toBeNull();
    expect(type.members).toHaveLength(2);
    expect(type.members).toContainEqual({
      name: "id",
      type: "string",
      isRequired: true,
      defaultValue: null,
      description: "The id.",
    });
    expect(type.members).toContainEqual({
      name: "width",
      type: "number",
      isRequired: false,
      defaultValue: null,
      description: "The width.",
    });
  });

  it("lists each method of a group by its full name", () => {
    const { members } = read("Api");

    expect(members).toHaveLength(3);
    expect(members).toContainEqual({
      name: "history.undo",
      type: "() => void",
      isRequired: true,
      defaultValue: null,
      description: "Takes a step back.",
    });
    expect(members).toContainEqual({
      name: "history.redo",
      type: "() => void",
      isRequired: false,
      defaultValue: null,
      description: "",
    });
    expect(members).toContainEqual({
      name: "state",
      type: "{ page: number }",
      isRequired: true,
      defaultValue: null,
      description: "",
    });
  });

  it("gives a union alias its code with an indent of 2 spaces, and no members", () => {
    expect(read("Rule")).toEqual({
      name: "Rule",
      description: "A rule or a group.",
      members: [],
      code: "type Rule =\n  | {\n    field: string;\n  }\n  | {\n    group: string;\n  };",
    });
  });

  it("leaves out the members that TypeScript gives an array", () => {
    const type = read("Names");

    expect(type.members).toEqual([]);
    expect(type.code).toBe("type Names = ReadonlyArray<string>;");
  });
});
