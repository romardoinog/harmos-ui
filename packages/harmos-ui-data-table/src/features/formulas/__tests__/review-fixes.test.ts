import { beforeAll, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type FormulaFunction } from "../types";
import { isFormulaError } from "../utils/formula-values";
import loadFormulaRuntime from "../utils/load-formula-runtime";

// Each value of a range that a formula walks goes through this check, so its calls measure the work.
vi.mock("../utils/formula-values", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../utils/formula-values")>();
  return { ...actual, isFormulaError: vi.fn(actual.isFormulaError) };
});

beforeAll(async () => {
  await loadFormulaRuntime();
});

function setup(props: Partial<DataTableProps> & Pick<DataTableProps, "rows">) {
  return createTable({
    label: "Items",
    columns: [
      { field: "price", type: "number" },
      { field: "result", allowFormulas: true },
    ],
    ...props,
  }).table.api;
}

describe("the & operator", () => {
  it("returns #VALUE! for a text longer than 32767 characters", () => {
    // Each row joins the text of the row above with itself.
    const rows = Array.from({ length: 40 }, (_, index) => {
      const above = `REF(COLUMN("result"), ROW(${index}))`;
      return {
        id: index + 1,
        result: index === 0 ? "0123456789abcdef" : `=${above}&${above}`,
      };
    });
    const api = setup({ rows });
    const read = (id: number) => api.getFormulaResult(id, "result")?.value;
    const tooLong = { kind: "error", code: "#VALUE!" };

    expect(read(11)).toHaveLength(16_384);
    expect(read(12)).toMatchObject(tooLong);
    expect(read(40)).toMatchObject(tooLong);
  });
});

describe("a share of a column total in each row", () => {
  it("does not walk the whole column again for each row", () => {
    const count = 500;
    const share = '=price/SUM(COLUMN_VALUES("price"))';
    const rows = Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      price: 1,
      result: share,
    }));
    const api = setup({ rows, sortModel: [{ field: "result", sort: "asc" }] });
    const readAll = () => {
      for (const { id } of rows) api.getFormulaResult(id, "result");
    };
    api.getSortedRowIds();
    readAll();
    vi.mocked(isFormulaError).mockClear();

    const dearer = { id: 1, price: 2 };
    api.updateRows([dearer]);
    api.getSortedRowIds();
    readAll();

    expect(api.getFormulaResult(1, "result")?.value).toBe(2 / (count + 1));
    expect(vi.mocked(isFormulaError).mock.calls.length).toBeLessThan(
      count * 100,
    );
  });
});

/** Returns the result of `=code*1` for a row with this text in `code`. */
function timesOne(code: string) {
  const api = setup({
    columns: [{ field: "code" }, { field: "result", allowFormulas: true }],
    rows: [{ id: 1, code, result: "=code*1" }],
  });
  return api.getFormulaResult(1, "result")?.value;
}

const NOT_A_NUMBER = { kind: "error", code: "#VALUE!" };

describe("a text as a number", () => {
  const digits = "1".repeat(32_000);

  it.each<[string, string]>([
    ["digits and a letter", `${digits}x`],
    ["a fraction and a letter", `${digits}.${digits}x`],
  ])("refuses a long run of %s in a short time", (_case, code) => {
    const start = performance.now();

    const value = timesOne(code);

    expect(performance.now() - start).toBeLessThan(1000);
    expect(value).toMatchObject(NOT_A_NUMBER);
  });

  it.each<[string, number]>([
    ["12", 12],
    [" 12.5 ", 12.5],
    ["5.", 5],
    ["-.5", -0.5],
    ["+5", 5],
    ["1E5", 100_000],
    ["1e-2", 0.01],
    ["+2.5e+1", 25],
  ])("reads %j as a number", (code, expected) => {
    expect(timesOne(code)).toBe(expected);
  });

  it.each(["1.2.3", "e5", ".", "+", "1e", "12abc", "1 2"])(
    "does not read %j as a number",
    (code) => {
      expect(timesOne(code)).toMatchObject(NOT_A_NUMBER);
    },
  );
});

const POSITION_COLUMNS = [
  { field: "a", type: "number" },
  { field: "f", type: "number", allowFormulas: true },
] as const;

/** Three rows with `a` 1, 5 and 3, and one formula each in `f`. */
function positionTable(formulas: ReadonlyArray<string>) {
  const { table, start } = createTable({
    label: "Items",
    columns: POSITION_COLUMNS,
    rows: [1, 5, 3].map((a, index) => ({
      id: index + 1,
      a,
      f: formulas[index],
    })),
    formulaA1Notation: true,
  });
  start();
  const readAll = () =>
    [1, 2, 3].map((id) => table.api.getFormulaResult(id, "f")?.value);
  return { api: table.api, selectors: table.selectors, readAll };
}

describe("a formula that reads a position, with pages", () => {
  it("reads the new order after a sort by the formula column", () => {
    const { api, selectors, readAll } = positionTable([
      "=SUM(A$1:A$2)",
      "=$A$1+1",
      "=$A$1",
    ]);
    expect(readAll()).toEqual([6, 2, 1]);

    api.setSortModel([{ field: "f", sort: "asc" }]);

    expect(selectors.pageRowIds()).toEqual([3, 2, 1]);
    expect(readAll()).toEqual([8, 4, 3]);
  });

  it("reads the new order after a filter on the formula column", () => {
    const { api, selectors, readAll } = positionTable([
      "=$A$1",
      "=$A$1+1",
      "=$A$1+2",
    ]);
    expect(readAll()).toEqual([1, 2, 3]);

    api.setFilterModel({ items: [{ field: "f", operator: ">", value: 1 }] });

    expect(selectors.pageRowIds()).toEqual([2, 3]);
    // Row 2 is the first row now.
    expect(readAll().slice(1)).toEqual([6, 7]);
  });

  it("keeps the result of a reference by field after a sort", () => {
    const { api, selectors, readAll } = positionTable(["=a*2", "=a*2", "=a*2"]);
    expect(readAll()).toEqual([2, 10, 6]);

    api.setSortModel([{ field: "f", sort: "desc" }]);

    expect(selectors.pageRowIds()).toEqual([2, 3, 1]);
    expect(readAll()).toEqual([2, 10, 6]);
  });
});

describe("a share of COLUMN_VALUES while the table filters", () => {
  const AMOUNTS = [
    { id: "1", name: "Rent", amount: 18000 },
    { id: "2", name: "Food", amount: 9500 },
    { id: "3", name: "Fun", amount: 3000 },
    { id: "4", name: "Phone", amount: 1200 },
    { id: "5", name: "Fees", amount: 800 },
  ];
  /** The amounts of Food, Fun and Fees, which hold an "f". */
  const LEFT = 9500 + 3000 + 800;

  function shareTable(valueFormatter?: (value: unknown) => string) {
    const share = '=amount/SUM(COLUMN_VALUES("amount"))';
    const { table } = createTable({
      label: "Costs",
      columns: [
        { field: "name" },
        { field: "amount", type: "number" },
        {
          field: "share",
          type: "number",
          allowFormulas: true,
          valueFormatter,
        },
      ],
      rows: AMOUNTS.map((row) => ({ ...row, share })),
    });
    const read = (id: string) =>
      Number(table.api.getFormulaResult(id, "share")?.value);
    const readAll = () => AMOUNTS.map((row) => read(row.id));
    return { api: table.api, selectors: table.selectors, read, readAll };
  }

  const SEARCH = { items: [], quickFilterValues: ["f"] };

  it.each([
    { name: "the search", model: SEARCH, format: undefined },
    {
      name: "the search of a formatted column",
      model: SEARCH,
      format: (value: unknown) => Number(value).toFixed(3),
    },
    {
      name: "a filter rule",
      model: { items: [{ field: "name", operator: "contains", value: "f" }] },
      format: undefined,
    },
  ])("adds up to 100% over the rows that $name leaves", (given) => {
    const { api, selectors, read, readAll } = shareTable(given.format);
    readAll();

    api.setFilterModel(given.model);

    expect(selectors.visibleRowIds()).toEqual(["2", "3", "5"]);
    expect(read("2")).toBeCloseTo(9500 / LEFT, 10);
    expect(read("3")).toBeCloseTo(3000 / LEFT, 10);
    expect(read("5")).toBeCloseTo(800 / LEFT, 10);
    expect(read("2") + read("3") + read("5")).toBeCloseTo(1, 10);
  });

  it("counts every row again after the search ends", () => {
    const { api, read, readAll } = shareTable();
    readAll();
    api.setQuickFilterValues(["f"]);
    readAll();

    api.setQuickFilterValues([]);

    expect(read("1")).toBeCloseTo(18000 / 32500, 10);
  });
});

describe("changing formulaFunctions with stable rows and columns", () => {
  const ROWS = [
    { id: 1, score: "=SCORE(1)" },
    { id: 2, score: "=SCORE(2)" },
  ];
  const COLUMNS: DataTableProps["columns"] = [
    { field: "score", type: "number", allowFormulas: true },
  ];

  function makeFunctions(
    first: number,
    second: number,
  ): Array<FormulaFunction> {
    return [
      {
        functionName: "SCORE",
        minArgs: 1,
        maxArgs: 1,
        signature: "SCORE(index)",
        apply: ([index]) => (index === 1 ? first : second),
      },
    ];
  }

  it("refreshes numeric filter, quick search, and sorting when formulaFunctions changes", () => {
    const base: DataTableProps = {
      label: "Scores",
      rows: ROWS,
      columns: COLUMNS,
      formulaFunctions: makeFunctions(1, 2),
    };
    const controller = createTable(base);
    controller.start();
    const { table } = controller;

    // Numeric filter > 10 initially excludes both rows (1 and 2).
    table.api.setFilterModel({
      items: [{ field: "score", operator: ">", value: 10 }],
    });
    expect(table.selectors.visibleRowIds()).toEqual([]);

    // Updating formulaFunctions to return 40 and 20 includes both rows with same rows/columns refs.
    controller.updateProps({
      ...base,
      formulaFunctions: makeFunctions(40, 20),
    });
    expect(table.selectors.visibleRowIds()).toEqual([1, 2]);

    // Quick search uses the updated computed values.
    table.api.setFilterModel({ items: [], quickFilterValues: ["40"] });
    expect(table.selectors.visibleRowIds()).toEqual([1]);

    // Sorting reflects the updated computed order (20 before 40).
    table.api.setFilterModel({ items: [] });
    table.api.setSortModel([{ field: "score", sort: "asc" }]);
    expect(table.selectors.visibleRowIds()).toEqual([2, 1]);

    // Replacing formulaFunctions again to reverse order (10 and 30) updates sort order.
    controller.updateProps({
      ...base,
      formulaFunctions: makeFunctions(10, 30),
    });
    expect(table.selectors.visibleRowIds()).toEqual([1, 2]);
  });
});
