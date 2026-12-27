import { beforeAll, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import {
  type FormulaArgument,
  type FormulaErrorCode,
  type FormulaFunction,
  type FormulaScalar,
} from "../types";
import loadFormulaRuntime from "../utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

interface Item {
  id: number;
  name: string;
  price: number;
  qty: number;
  "unit price": number;
  note: string | null;
  result: string | number;
  _action?: undefined;
}

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "price", type: "number" },
  { field: "qty", type: "number" },
  { field: "unit price", type: "number" },
  { field: "note" },
  { field: "result", type: "number", allowFormulas: true },
];

function makeRows(...results: ReadonlyArray<string | number>): Array<Item> {
  const base = [
    { id: 1, name: "Apple", price: 10, qty: 2 },
    { id: 2, name: "Banana", price: 5, qty: 4 },
    { id: 3, name: "Cherry", price: 8, qty: 1 },
  ];
  return base.map((item, index) => ({
    ...item,
    "unit price": item.price,
    note: null,
    result: results[index] ?? 0,
  }));
}

function setup(rows: Array<Item>, props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "Items",
    columns: COLUMNS,
    rows,
    ...props,
  });
  const api = controller.table.api;
  const read = (id: number) => api.getFormulaResult(id, "result")?.value;
  return { ...controller, api, read };
}

function evaluate(formula: string, props: Partial<DataTableProps> = {}) {
  return setup(makeRows(formula), props).read(1);
}

function error(code: FormulaErrorCode) {
  return { kind: "error", code };
}

function isScalar(value: FormulaArgument | undefined): value is FormulaScalar {
  if (value === undefined) return false;
  if (value === null || typeof value !== "object") return true;
  return value instanceof Date;
}

describe("formula language", () => {
  it.each<[string, FormulaScalar]>([
    ["=1+2*3", 7],
    ["=10-4-3", 3],
    ["=2^3^2", 64],
    ["=-2^2", 4],
    ['="a"&1+2', "a3"],
    ['="ab"="A"&"B"', true],
    ["=2<=2", true],
    ['="say ""hi"""', 'say "hi"'],
    ['=FIELD("unit price")+1', 11],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it.each<[string, FormulaScalar]>([
    ["=sum(1,2,3)", 6],
    ["=AVERAGE(2,4)", 3],
    ["=MIN(3,1,2)+MAX(3,1,2)*10", 31],
    ['=COUNT(1,"a",2)', 2],
    ["=COUNTA(price,note)", 1],
    ["=ROUND(2.5)", 3],
    ["=ROUND(3.14159,2)", 3.14],
    ["=MOD(-7,3)", 2],
    ["=MOD(7,-3)", -2],
    ["=ABS(-4)+POWER(2,10)", 1028],
    ["=IF(FALSE,1/0,5)", 5],
    ["=AND(FALSE,1/0)", false],
    ["=OR(TRUE,1/0)", true],
    ["=NOT(TRUE)", false],
    ["=IFERROR(1/0,7)", 7],
    ["=ISBLANK(note)", true],
    ['=CONCAT("a",1)&CONCATENATE("b","c")', "a1bc"],
    ['=LEN("abc")', 3],
    ['=UPPER("ab")&LOWER("CD")', "ABcd"],
    ['=TRIM("  a   b ")', "a b"],
    ['=LEFT("abc")&RIGHT("abc",2)', "abc"],
  ])("runs the built-in function in %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it.each<[string, FormulaErrorCode]>([
    ["=1+", "#ERROR!"],
    ["=FORMATTED(1)", "#ERROR!"],
    ["=NOPE(1)", "#NAME?"],
    ['="a"*2', "#VALUE!"],
    ["=ROUND()", "#VALUE!"],
    ['=COLUMN_VALUES("price")', "#VALUE!"],
    ["=1/0", "#DIV/0!"],
    ["=missing+1", "#REF!"],
    ["=Price", "#REF!"],
    ["=B2", "#REF!"],
    ['=REF(COLUMN("price"),ROW(99))', "#REF!"],
    ["=result", "#CYCLE!"],
  ])("returns an error for %s: %s", (formula, code) => {
    expect(evaluate(formula)).toMatchObject(error(code));
  });

  it("reads the value of the valueGetter and not the shown text", () => {
    const columns: ReadonlyArray<DataTableColumn> = [
      {
        field: "price",
        type: "number",
        valueGetter: (value) => Number(value) * 10,
        valueFormatter: (value) => `$${String(value)}`,
      },
      { field: "result", allowFormulas: true },
    ];

    expect(evaluate("=price+1", { columns })).toBe(101);
    expect(evaluate("=FORMATTED(price)", { columns })).toBe("$100");
  });
});

describe("formula cells", () => {
  it("keeps the source in the row and returns the result for the cell", () => {
    const { api } = setup(makeRows("=price*qty"));

    expect(api.getFormulaResult(1, "result")).toEqual({
      source: "=price*qty",
      value: 20,
    });
    expect(api.getCellValue(1, "result")).toBe(20);
    expect(api.getRow(1)).toMatchObject({ result: "=price*qty" });
  });

  it.each<[string, number, string]>([
    ["a plain number", 1, "result"],
    ["a column without allowFormulas", 1, "name"],
    ["an unknown row", 99, "result"],
  ])("has no result for %s", (_case, id, field) => {
    const rows = makeRows(5).map((row) => ({ ...row, name: "=1+1" }));

    expect(setup(rows).api.getFormulaResult(id, field)).toBeNull();
  });

  it("treats a text after a leading apostrophe as literal text", () => {
    const { api } = setup(makeRows("'=1+1"));

    expect(api.getFormulaResult(1, "result")).toBeNull();
  });

  it("stops and restarts with disableFormulas", () => {
    const rows = makeRows("=price*qty");
    const { api, read, updateProps } = setup(rows);
    const props = { label: "Items", columns: COLUMNS, rows };

    updateProps({ ...props, disableFormulas: true });
    expect(api.getFormulaResult(1, "result")).toBeNull();

    updateProps({ ...props, disableFormulas: false });
    expect(read(1)).toBe(20);
  });

  it("computes a formula again after the row of a reference changes", () => {
    const rows = makeRows("=price*qty", '=REF(COLUMN("result"),ROW(1))+1');
    const { api, read } = setup(rows);
    const [first] = rows;
    if (first === undefined) throw new Error("no row");
    expect(read(2)).toBe(21);

    const change: Item = { ...first, price: 30 };

    api.updateRows([change]);

    expect(read(1)).toBe(60);
    expect(read(2)).toBe(61);
  });

  it("computes the formulas of a new rows prop", () => {
    const { read, updateProps } = setup(makeRows("=price*qty"));
    expect(read(1)).toBe(20);

    updateProps({
      label: "Items",
      columns: COLUMNS,
      rows: makeRows("=price+qty"),
    });

    expect(read(1)).toBe(12);
  });

  it("publishes formulaEvaluated for the changed cells only", () => {
    const rows = makeRows("=price*qty", "=price*qty");
    const { api, read } = setup(rows);
    const [first] = rows;
    if (first === undefined) throw new Error("no row");
    read(1);
    read(2);
    const changed: Array<{ id: string | number; field: string }> = [];
    api.subscribeEvent("formulaEvaluated", (params) => {
      changed.push(...params.changedCells);
    });

    const change: Item = { ...first, price: 30 };

    api.updateRows([change]);
    read(1);

    expect(changed).toContainEqual({ id: 1, field: "result" });
    expect(changed).not.toContainEqual({ id: 2, field: "result" });
  });

  it("reports a circle between two cells", () => {
    const { read } = setup(
      makeRows(
        '=REF(COLUMN("result"),ROW(2))',
        '=REF(COLUMN("result"),ROW(1))',
      ),
    );

    expect(read(1)).toMatchObject(error("#CYCLE!"));
    expect(read(2)).toMatchObject(error("#CYCLE!"));
  });

  it("sorts by the result and not by the source", () => {
    const { api } = setup(makeRows("=1+2", "=10-9", "=1*2"), {
      initialState: {
        sorting: { sortModel: [{ field: "result", sort: "asc" }] },
      },
    });

    expect(api.getSortedRowIds()).toEqual([2, 3, 1]);
  });
});

describe("references and ranges", () => {
  it.each<[string, number]>([
    ['=REF(COLUMN("price"),ROW(2))', 5],
    ["=REF(COLUMN_POSITION(2),ROW_POSITION(2))", 5],
    ['=SUM(COLUMN_VALUES("price"))', 23],
    ["=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(3),ROW_TO(2)))", 21],
    [
      "=SUM(RANGE_REF(COLUMN_FROM(FIXED(2)),ROW_FROM(FIXED(1)),COLUMN_TO(FIXED(2)),ROW_TO(FIXED(2))))",
      15,
    ],
    ["=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(2),ROW_TO(99)))", 23],
    ["=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(50),COLUMN_TO(2),ROW_TO(60)))", 0],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluate(formula)).toBe(expected);
  });

  it("offsets an ANCHOR range from the cell of the formula", () => {
    const window =
      "=SUM(RANGE_REF(COLUMN_FROM(ANCHOR(-4)),ROW_FROM(ANCHOR(-1)),COLUMN_TO(ANCHOR(-4)),ROW_TO(ANCHOR(0))))";
    const { read } = setup(makeRows(window, window));

    expect(read(2)).toBe(15);
    expect(read(1)).toMatchObject(error("#REF!"));
  });

  it("passes on the error of a cell inside a range", () => {
    const { read } = setup(
      makeRows(
        "=SUM(RANGE_REF(COLUMN_FROM(6),ROW_FROM(2),COLUMN_TO(6),ROW_TO(3)))",
        "=1/0",
        1,
      ),
    );

    expect(read(1)).toMatchObject(error("#DIV/0!"));
  });

  it("moves a position with the sort and keeps a row id", () => {
    const { api, read } = setup(
      makeRows(
        '=REF(COLUMN("price"),ROW_POSITION(1))',
        '=REF(COLUMN("price"),ROW(1))',
      ),
    );
    expect(read(1)).toBe(10);

    api.setSortModel([{ field: "price", sort: "asc" }]);

    expect(read(1)).toBe(5);
    expect(read(2)).toBe(10);
  });

  it("leaves filtered rows out of COLUMN_VALUES", () => {
    const value = evaluate('=SUM(COLUMN_VALUES("price"))', {
      initialState: {
        filter: {
          filterModel: {
            items: [{ field: "price", operator: ">", value: 6 }],
          },
        },
      },
    });

    expect(value).toBe(18);
  });
});

describe("A1 notation", () => {
  it.each<[string, number]>([
    ["=B2", 5],
    ["=B$1+$C2", 14],
    ["=SUM(B1:C2)", 21],
    ["=SUM($B$1:$B$2)", 15],
    ["=SUM(B:B)", 23],
    ["=price+1", 11],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluate(formula, { formulaA1Notation: true })).toBe(expected);
  });

  it("reads a field that looks like an address through FIELD", () => {
    const value = evaluate('=FIELD("q1")*2', {
      formulaA1Notation: true,
      columns: [...COLUMNS, { field: "q1", valueGetter: () => 4 }],
    });

    expect(value).toBe(8);
  });
});

describe("formulaFunctions", () => {
  const twice: FormulaFunction = {
    functionName: "TWICE",
    minArgs: 1,
    maxArgs: 1,
    apply: ([value], context) => {
      if (!isScalar(value)) return null;
      const number = context.toNumber(value);
      return typeof number === "number" ? number * 2 : number;
    },
  };

  it.each<[string, unknown]>([
    ["=twice(price)", 20],
    ['=TWICE("a")', expect.objectContaining(error("#VALUE!"))],
    ["=TWICE(1,2)", expect.objectContaining(error("#VALUE!"))],
    ["=SUM(1)", expect.objectContaining(error("#NAME?"))],
  ])("replaces the built-in functions: %s", (formula, expected) => {
    expect(evaluate(formula, { formulaFunctions: [twice] })).toEqual(expected);
  });

  it("gives the function the helpers and the current cell", () => {
    const probe: FormulaFunction = {
      functionName: "PROBE",
      minArgs: 0,
      maxArgs: 0,
      apply: (_args, context) =>
        [
          context.toText(5),
          context.isEmpty(null),
          context.toBoolean(false),
          context.currentCell.id,
          context.currentCell.field,
        ].join("|"),
    };

    expect(evaluate("=PROBE()", { formulaFunctions: [probe] })).toBe(
      "5|true|false|1|result",
    );
  });

  it("gives a range row by row to a function that accepts ranges", () => {
    const apply = vi.fn<FormulaFunction["apply"]>(() => 1);
    const spy: FormulaFunction = {
      functionName: "SPY",
      minArgs: 1,
      maxArgs: null,
      acceptsRanges: true,
      apply,
    };

    evaluate(
      "=SPY(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(3),ROW_TO(2)))",
      { formulaFunctions: [spy] },
    );

    expect(apply.mock.calls[0]?.[0]).toEqual([
      { kind: "range", values: [10, 2, 5, 4] },
    ]);
  });

  it.each([
    [true, 1],
    [false, 0],
  ])(
    "passes an error argument only with acceptsErrors %s",
    (accepts, calls) => {
      const apply = vi.fn<FormulaFunction["apply"]>(() => 1);
      const spy: FormulaFunction = {
        functionName: "SPY",
        minArgs: 1,
        maxArgs: 1,
        acceptsErrors: accepts,
        apply,
      };
      const functions: ReadonlyArray<FormulaFunction> = [
        spy,
        {
          functionName: "FAIL",
          minArgs: 0,
          maxArgs: 0,
          apply: () => ({ kind: "error", code: "#VALUE!", message: "no" }),
        },
      ];

      evaluate("=SPY(FAIL())", { formulaFunctions: functions });

      expect(apply).toHaveBeenCalledTimes(calls);
    },
  );

  it.each(["REF", "FIELD", "TRUE", "FORMATTED"])(
    "refuses a function with the reserved name %s",
    (functionName) => {
      const reserved: FormulaFunction = { ...twice, functionName };

      expect(evaluate("=1", { formulaFunctions: [twice] })).toBe(1);
      expect(() => evaluate("=1", { formulaFunctions: [reserved] })).toThrow();
    },
  );
});
