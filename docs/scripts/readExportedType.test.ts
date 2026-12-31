import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { readExportedType } from "./readExportedType";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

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
export interface OwnCell {
    /** The id. */
    id: string;
    /** False, the app gave the row. */
    made: false;
    /** The row of the app. */
    row: string;
}
export interface MadeCell {
    /** The id. */
    id: string;
    /** True, the table made the row. */
    made: true;
    row: number;
    extra: string;
}
export declare type Cell = OwnCell | MadeCell;
export declare type CellOrNone = OwnCell | "none";
export interface Left {
    left: string;
}
export interface Right {
    right: string;
}
export declare type Apart = Left | Right;
export interface Fixed {
    id: string;
    width: number;
}
export interface Loose {
    id: string;
    width?: number;
}
export declare type Sized = Fixed | Loose;
export interface Full<T extends object> {
    kind: "full";
    item: T;
}
export interface Part<T extends object> {
    kind: "part";
    item: Partial<T>;
}
export declare type Box<T extends object> = Full<T> | Part<T>;
export declare type Three = Left | Right | Fixed;
export interface ById {
    get(id: string): string;
}
export interface ByIndex {
    get(index: number): string;
}
export declare type Source = ById | ByIndex;
export interface Undo {
    history: {
        undo(): void;
    };
}
export interface Redo {
    history: {
        redo(): void;
    };
}
export declare type Steps = Undo | Redo;
export interface Held<T> {
    item: T;
}
export interface Sent<T> {
    item: T;
}
export declare type Parcel = Held<string> | Sent<number>;
export declare type Pair = Held<string> | Held<number>;
export interface HistoryBase {
    history: {
        undo(): void;
        redo(): void;
    };
}
export interface OwnSteps extends HistoryBase {
    kind: "own";
}
export interface MadeSteps extends HistoryBase {
    kind: "made";
}
export declare type Both = OwnSteps | MadeSteps;
export interface Keyed<K> {
    key: K;
    label: string;
}
export interface Named<N> {
    key: N;
    label: string;
}
export declare type Lookup = Keyed<string> | Named<string>;
export declare type Same = Held<string> | Sent<string>;
`;

// An installed package has its name in the path. The compiler reads the real path of a package of
// the workspace, which is its folder under `packages/`.
const INSTALLED_TABLE = "@romardoinog/harmos-ui-data-table";
const WORKSPACE_TABLE = "packages/harmos-ui-data-table/dist";
const WORKSPACE_COMPONENTS = "packages/harmos-ui/dist";
// A type of the data table that takes one member from a folder that is no package.
const MIXED_TABLE = `${WORKSPACE_TABLE}/mixed`;
// The same, but the folder of the outside member is named like a package.
const NEAR_TABLE = `${WORKSPACE_TABLE}/near`;
const MIXED_FILES: Readonly<Record<string, string>> = {
  "packages/harmos-ui/other/outside.d.ts": `
export interface Outside {
    /** A member of a folder that is not the built folder. */
    outside: string;
}
`,
  [`${NEAR_TABLE}/types.d.ts`]: `
import type { Outside } from "../../../harmos-ui/other/outside";
export interface Mixed extends Outside {
    /** The width. */
    width?: number;
}
`,
  "other/index.d.ts": `
export interface Outside {
    /** A member of another folder. */
    outside: string;
}
`,
  [`${MIXED_TABLE}/types.d.ts`]: `
import type { Outside } from "../../../../other/index";
export interface Mixed extends Outside {
    /** The width. */
    width?: number;
}
`,
};

let folder = "";
let program: ts.Program;
let checker: ts.TypeChecker;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "read-exported-type-"));
  // The code lists only the members that a file of the packages declares.
  const files = [INSTALLED_TABLE, WORKSPACE_TABLE, WORKSPACE_COMPONENTS].map(
    (name) => {
      const packageFolder = join(folder, name);
      mkdirSync(packageFolder, { recursive: true });
      const file = join(packageFolder, "types.d.ts");
      writeFileSync(file, TYPES);
      return file;
    },
  );
  for (const [name, text] of Object.entries(MIXED_FILES)) {
    const file = join(folder, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    files.push(file);
  }
  program = ts.createProgram(files, {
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

function read(typeName: string, packageFolder = INSTALLED_TABLE) {
  const file = join(folder, packageFolder, "types.d.ts");
  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  const exported = module ? checker.getExportsOfModule(module) : [];
  const symbol = exported.find(({ name }) => name === typeName);
  if (symbol == null) throw new Error(`No type ${typeName}`);
  return readExportedType(checker, symbol);
}

describe("readExportedType", () => {
  it.each([INSTALLED_TABLE, WORKSPACE_TABLE, WORKSPACE_COMPONENTS])(
    "lists the own and the inherited members of an interface in %s, with no code",
    (packageFolder) => {
      const type = read("Column", packageFolder);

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
    },
  );

  it.each([INSTALLED_TABLE, WORKSPACE_TABLE])(
    "lists each method of a group in %s by its full name",
    (packageFolder) => {
      const { members } = read("Api", packageFolder);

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
    },
  );

  it.each([MIXED_TABLE, NEAR_TABLE])(
    "leaves out a member of %s that a file outside the packages declares",
    (packageFolder) => {
      const source = program.getSourceFile(
        join(folder, packageFolder, "types.d.ts"),
      );
      // Without an error, the fixture resolves its import, so the type has the outside member.
      expect(program.getSemanticDiagnostics(source)).toEqual([]);

      expect(read("Mixed", packageFolder).members).toEqual([
        {
          name: "width",
          type: "number",
          isRequired: false,
          defaultValue: null,
          description: "The width.",
        },
      ]);
    },
  );

  it("gives a union alias its code with an indent of 2 spaces, and no members", () => {
    expect(read("Rule")).toEqual({
      name: "Rule",
      description: "A rule or a group.",
      members: [],
      code: "type Rule =\n  | {\n    field: string;\n  }\n  | {\n    group: string;\n  };",
    });
  });

  it("lists the shared members of a union of interfaces in the order of the first case, with its code", () => {
    const { members, code } = read("Cell");

    expect(members.map(({ name }) => name)).toEqual(["id", "made", "row"]);
    expect(code).toBe("type Cell = OwnCell | MadeCell;");
  });

  it("leaves out a member that only one case of a union of interfaces has", () => {
    const names = read("Cell").members.map(({ name }) => name);

    // An empty list would hold no `extra` either, so a shared member must be in it.
    expect(names).toContain("id");
    expect(names).not.toContain("extra");
  });

  it.each([
    ["id", "string"],
    ["made", "boolean"],
    ["row", "string | number"],
  ])(
    "requires the shared member %s of a union and gives it the type %s",
    (name, type) => {
      expect(read("Cell").members).toContainEqual(
        expect.objectContaining({ name, type, isRequired: true }),
      );
    },
  );

  it.each([
    ["id", "The id."],
    ["made", "False, the app gave the row. True, the table made the row."],
    ["row", "The row of the app."],
  ])("describes the shared member %s of a union as %j", (name, description) => {
    expect(read("Cell").members).toContainEqual(
      expect.objectContaining({ name, description }),
    );
  });

  it("gives a union of an interface and a text its code, and no members", () => {
    const { members, code } = read("CellOrNone");

    expect(members).toEqual([]);
    expect(code).toBe('type CellOrNone = OwnCell | "none";');
  });

  it.each([
    ["Apart", "type Apart = Left | Right;"],
    ["Three", "type Three = Left | Right | Fixed;"],
  ])(
    "gives the union %s, with no member that every case has, its code and no members",
    (typeName, expected) => {
      const { members, code } = read(typeName);

      expect(members).toEqual([]);
      expect(code).toBe(expected);
    },
  );

  it.each([
    ["width", "number", false],
    ["id", "string", true],
  ])(
    "gives the member %s of a union with an optional case the type %s and isRequired %s",
    (name, type, isRequired) => {
      expect(read("Sized").members).toContainEqual(
        expect.objectContaining({ name, type, isRequired }),
      );
    },
  );

  it("lists the members of a union of generic interfaces in the order of the first case, with its code", () => {
    const { members, code } = read("Box");

    expect(members.map(({ name }) => name)).toEqual(["kind", "item"]);
    expect(code).toBe("type Box<T extends object> = Full<T> | Part<T>;");
  });

  it.each([
    ["kind", '"full" | "part"'],
    ["item", "T | Partial<T>"],
  ])(
    "gives the member %s of a union of generic interfaces the type %s",
    (name, type) => {
      expect(read("Box").members).toContainEqual(
        expect.objectContaining({ name, type }),
      );
    },
  );

  it("gives a method that the cases of a union declare differently both signatures", () => {
    expect(read("Source").members).toContainEqual(
      expect.objectContaining({
        name: "get",
        type: "((id: string) => string) | ((index: number) => string)",
      }),
    );
  });

  it("lists a group of methods that differs between the cases as one member", () => {
    const names = read("Steps").members.map(({ name }) => name);

    expect(names).toEqual(["history"]);
  });

  it.each(["Parcel", "Pair"])(
    "joins the types of a member of %s that the cases write with the same text",
    (typeName) => {
      expect(read(typeName).members).toContainEqual(
        expect.objectContaining({ name: "item", type: "string | number" }),
      );
    },
  );

  it.each([
    ["Lookup", "key"],
    ["Same", "item"],
  ])(
    "gives a member of %s, where each case declares %s with a type parameter, the type that the parameter stands for",
    (typeName, name) => {
      expect(read(typeName).members).toContainEqual(
        expect.objectContaining({ name, type: "string" }),
      );
    },
  );

  it("keeps the type of a member that each case of a union declares itself with the same plain type", () => {
    const { members } = read("Lookup");
    const names = members.map(({ name }) => name);

    expect(names).toContain("key");
    expect(names).toContain("label");
    expect(members).toContainEqual(
      expect.objectContaining({ name: "label", type: "string" }),
    );
  });

  it("lists each method of a group that the cases of a union take from one base", () => {
    const names = read("Both").members.map(({ name }) => name);

    expect(names).toContain("history.undo");
    expect(names).toContain("history.redo");
    expect(names).not.toContain("history");
  });

  it("leaves out the members that TypeScript gives an array", () => {
    const type = read("Names");

    expect(type.members).toEqual([]);
    expect(type.code).toBe("type Names = ReadonlyArray<string>;");
  });
});
