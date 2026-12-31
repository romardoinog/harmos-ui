import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "./load-formula-runtime";
import { type FormulaCellPlace } from "./resolve-reference";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const ROWS = [
  { id: 7, name: "Apple", price: 10, qty: 2 },
  { id: 8, name: "Banana", price: 5, qty: 4 },
  { id: 9, name: "Cherry", price: 8, qty: 1 },
];

/** The columns are A to E, and the rows 7, 8 and 9 stand at the positions 1, 2 and 3. */
function setup(props: Partial<DataTableProps> = {}) {
  const { table, start } = createTable({
    label: "Items",
    columns: [
      { field: "name" },
      { field: "price", type: "number" },
      { field: "qty", type: "number" },
      { field: "total", type: "number", allowFormulas: true },
      { field: "extra", type: "number", allowFormulas: true },
    ],
    rows: ROWS,
    ...props,
  });
  start();
  return table.api;
}

const A1 = { formulaA1Notation: true };

/** The cell that a fill copies. It has a cell on each side. */
const FROM: FormulaCellPlace = { id: 8, field: "total" };

const TARGETS = {
  up: { id: 7, field: "total" },
  down: { id: 9, field: "total" },
  left: { id: 8, field: "qty" },
  right: { id: 8, field: "extra" },
  upLeft: { id: 7, field: "qty" },
  downRight: { id: 9, field: "extra" },
} as const satisfies Record<string, FormulaCellPlace>;

type Direction = keyof typeof TARGETS;

function move(
  source: string,
  direction: Direction,
  props?: Partial<DataTableProps>,
) {
  return setup(props).shiftFormula(source, FROM, TARGETS[direction]);
}

/** Writes a range from the text inside of each of its four edges. */
function range(
  columnFrom: string,
  rowFrom: string,
  columnTo: string,
  rowTo: string,
) {
  return `RANGE_REF(COLUMN_FROM(${columnFrom}),ROW_FROM(${rowFrom}),COLUMN_TO(${columnTo}),ROW_TO(${rowTo}))`;
}

describe("a field of the same row", () => {
  it.each<[string, Direction, string]>([
    ["=name", "left", "=name"],
    ["=extra+1", "right", "=#REF!+1"],
    ["=FORMATTED(price)", "right", "=FORMATTED(qty)"],
    ["= price  + qty", "right", "= qty  + total"],
    ['="price"&price', "right", '="price"&qty'],
  ])("moves %s %s as %s", (source, direction, expected) => {
    expect(move(source, direction)).toBe(expected);
  });

  it("jumps over a hidden column and keeps a reference to it", () => {
    const moved = move("=price*qty", "right", {
      initialState: { columns: { columnVisibilityModel: { qty: false } } },
    });

    expect(moved).toBe("=total*qty");
  });

  it.each<[string, string]>([
    ["b", '=FIELD("unit price")'],
    ["c", '=FIELD("q1")'],
  ])(
    "writes FIELD around a name that cannot stand alone, for the cell %s",
    (field, expected) => {
      const api = setup({
        columns: [
          { field: "price" },
          { field: "unit price" },
          { field: "q1" },
          { field: "a", allowFormulas: true },
          { field: "b", allowFormulas: true },
          { field: "c", allowFormulas: true },
        ],
      });

      const moved = api.shiftFormula(
        "=price",
        { id: 8, field: "a" },
        { id: 8, field },
      );

      expect(moved).toBe(expected);
    },
  );
});

describe("a cell of another row", () => {
  it.each<[string, Direction, string]>([
    [
      '=REF(COLUMN("price"),ROW_POSITION(1))',
      "downRight",
      '=REF(COLUMN("qty"),ROW_POSITION(1))',
    ],
    [
      "=REF(COLUMN_POSITION(2),ROW(7))",
      "downRight",
      "=REF(COLUMN_POSITION(2),ROW(8))",
    ],
    ['=REF(COLUMN("extra"),ROW(7))', "right", "=#REF!"],
  ])("moves %s %s as %s", (source, direction, expected) => {
    expect(move(source, direction)).toBe(expected);
  });

  it("keeps a row that the filter hides", () => {
    const source = '=REF(COLUMN("price"),ROW(7))';
    const moved = move(source, "down", {
      initialState: {
        filter: {
          filterModel: {
            items: [{ field: "price", operator: "<", value: 10 }],
          },
        },
      },
    });

    expect(moved).toBe(source);
  });
});

describe("a range", () => {
  it.each<[string, Direction, string]>([
    [range("2", "1", "3", "2"), "downRight", range("3", "2", "4", "3")],
    [range("2", "2", "3", "3"), "upLeft", range("1", "1", "2", "2")],
    [
      range("FIXED(2)", "FIXED(1)", "FIXED(3)", "FIXED(2)"),
      "downRight",
      range("FIXED(2)", "FIXED(1)", "FIXED(3)", "FIXED(2)"),
    ],
    [
      range("FIXED(2)", "FIXED(1)", "3", "2"),
      "downRight",
      range("FIXED(2)", "FIXED(1)", "4", "3"),
    ],
    // The distance from the cell stays the same, so the text does too.
    [
      range("ANCHOR(-2)", "ANCHOR(-1)", "ANCHOR(-1)", "ANCHOR(0)"),
      "downRight",
      range("ANCHOR(-2)", "ANCHOR(-1)", "ANCHOR(-1)", "ANCHOR(0)"),
    ],
  ])("moves %s %s as %s", (source, direction, expected) => {
    expect(move(`=SUM(${source})`, direction)).toBe(`=SUM(${expected})`);
  });

  it.each<[string, Direction, string]>([
    ["the last row", "down", range("2", "1", "2", "3")],
    ["the last column", "right", range("2", "1", "5", "1")],
    ["the first row", "up", range("2", "1", "2", "3")],
    ["the first column", "left", range("1", "1", "2", "1")],
  ])("becomes #REF! past %s", (_case, direction, source) => {
    expect(move(`=SUM(${source})*2`, direction)).toBe("=SUM(#REF!)*2");
  });

  it("keeps a whole column, also with the A1 notation", () => {
    expect(move('=SUM(COLUMN_VALUES("price"))', "right")).toBe(
      '=SUM(COLUMN_VALUES("price"))',
    );
    expect(move("=SUM(B:B)", "right", A1)).toBe("=SUM(B:B)");
  });
});

describe("an address in the rows of the app", () => {
  it.each<[string, Direction, string]>([
    ["=B2", "downRight", "=C3"],
    ["=$B2", "downRight", "=$B3"],
    ["=B$2", "downRight", "=C$2"],
    // The stored form of the same cell.
    ["=$B$2", "downRight", "=REF(COLUMN_POSITION(2),ROW_POSITION(2))"],
    ["=C3*B1", "upLeft", "=B2*A1"],
    ["=B3", "down", "=#REF!"],
    ["=E1", "right", "=#REF!"],
    // In front of the first row and column, a reference stays where it is.
    ["=A1", "upLeft", "=A1"],
  ])("moves %s %s as %s", (source, direction, expected) => {
    expect(move(source, direction, A1)).toBe(expected);
  });
});

describe("a formula that a fill copies as it is", () => {
  it("is one with a syntax error", () => {
    expect(move("=price*(", "right")).toBe("=price*(");
  });

  it("is one from a cell without a place in the shown order", () => {
    const api = setup();
    const unknown = { id: 99, field: "gone" };

    expect(api.shiftFormula("=price", unknown, TARGETS.downRight)).toBe(
      "=price",
    );
  });
});

describe("a running total in the A1 notation", () => {
  it("grows with each row of a fill down", () => {
    const api = setup(A1);
    const first = { id: 7, field: "total" };
    const stored = api.toStoredFormula("=SUM(B$1:B1)", first);

    const shown = [7, 8, 9].map((id) => {
      const cell = { id, field: "total" };
      const total = api.shiftFormula(stored, first, cell);
      const change = { id, total };
      api.updateRows([change]);
      return api.toShownFormula(total, cell);
    });

    expect(shown).toEqual(["=SUM(B$1:B1)", "=SUM(B$1:B2)", "=SUM(B$1:B3)"]);
    expect([7, 8, 9].map((id) => api.getCellValue(id, "total"))).toEqual([
      10, 15, 23,
    ]);
  });
});
