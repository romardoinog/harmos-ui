import { afterEach, beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type FormulaErrorCode, type FormulaFunction } from "../types";
import { isFormulaError } from "../utils/formula-values";
import loadFormulaRuntime from "../utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function setup(props: Partial<DataTableProps> & Pick<DataTableProps, "rows">) {
  const { table, start } = createTable({
    label: "Items",
    columns: [
      { field: "a", type: "number" },
      { field: "note" },
      { field: "f", allowFormulas: true },
    ],
    ...props,
  });
  stops.push(start());
  const read = (id: RowId, field = "f") =>
    table.api.getFormulaResult(id, field)?.value;
  return { api: table.api, read };
}

/** Returns the result of a formula in a row whose `a` holds this number. */
function evaluate(formula: string, a = 0) {
  return setup({ rows: [{ id: 1, a, f: formula }] }).read(1);
}

function error(code: FormulaErrorCode) {
  return { kind: "error", code };
}

describe("a calculation without a finite result", () => {
  it.each<[string, number]>([
    ["=IFERROR(a^0.5,0)", 0],
    ["=IFERROR(10^400,0)", 0],
  ])("lets IFERROR replace it in %s", (formula, expected) => {
    expect(evaluate(formula, -4)).toBe(expected);
  });

  it.each(['="x"&a^0.5', '=IF(a^0.5>3,"big","small")'])(
    "gives #VALUE! before another step uses it in %s",
    (formula) => {
      expect(evaluate(formula, -4)).toMatchObject(error("#VALUE!"));
    },
  );
});

describe("a formula that reads a range", () => {
  /** Adds the numbers of a range, and notes the row of each formula that calls it. */
  function countedTotal() {
    const callers: Array<RowId> = [];
    const total: FormulaFunction = {
      functionName: "TOTAL",
      minArgs: 1,
      maxArgs: 1,
      acceptsRanges: true,
      apply: ([range], { currentCell }) => {
        callers.push(currentCell.id);
        if (range === null || typeof range !== "object") return null;
        if (!("kind" in range) || range.kind !== "range") return null;
        let sum = 0;
        for (const value of range.values) sum += Number(value);
        return sum;
      },
    };
    return { callers, total };
  }

  function countedTable() {
    const { callers, total } = countedTotal();
    const { api, read } = setup({
      rows: [1, 2, 3].map((id) => ({
        id,
        a: id,
        note: "old",
        f: '=TOTAL(COLUMN_VALUES("a"))',
      })),
      formulaFunctions: [total],
    });
    const readAll = () => [1, 2, 3].map((id) => read(id));
    return { api, callers, readAll };
  }

  it("runs again only in the edited row after an edit outside of the range", () => {
    const { api, callers, readAll } = countedTable();
    expect(readAll()).toEqual([6, 6, 6]);
    callers.length = 0;

    const change = { id: 2, note: "new" };
    api.updateRows([change]);

    expect(readAll()).toEqual([6, 6, 6]);
    expect(callers).toEqual([2]);
  });

  it("has the new result in every row after an edit inside of the range", () => {
    const { api, readAll } = countedTable();
    expect(readAll()).toEqual([6, 6, 6]);

    const change = { id: 2, a: 10 };
    api.updateRows([change]);

    expect(readAll()).toEqual([14, 14, 14]);
  });

  /** A row whose `getter` and `formula` columns both show two times `a`. */
  function makeDoubleRow(id: number, a: number, field: string, column: number) {
    return {
      id,
      a,
      formula: "=a*2",
      total: `=SUM(COLUMN_VALUES("${field}"))`,
      top: `=SUM(RANGE_REF(COLUMN_FROM(${column}),ROW_FROM(1),COLUMN_TO(${column}),ROW_TO(2)))`,
    };
  }

  describe.each<[string, string, number]>([
    ["a valueGetter column", "getter", 2],
    ["a formula column", "formula", 3],
  ])("over %s", (_name, field, column) => {
    function doubleTable() {
      const { api, read } = setup({
        columns: [
          { field: "a", type: "number" },
          {
            field: "getter",
            type: "number",
            valueGetter: (_value, row) => Number(Reflect.get(row, "a")) * 2,
          },
          { field: "formula", type: "number", allowFormulas: true },
          { field: "total", type: "number", allowFormulas: true },
          { field: "top", type: "number", allowFormulas: true },
        ],
        rows: [1, 2, 3].map((id) => makeDoubleRow(id, id, field, column)),
      });
      // Row 3 stays in the table and in the filter in each case.
      const readSums = () => [read(3, "total"), read(3, "top")];
      return { api, readSums };
    }

    type Api = ReturnType<typeof doubleTable>["api"];

    it.each<[string, (api: Api) => void, [total: number, top: number]]>([
      [
        "an edit",
        (api) => {
          const change = { id: 1, a: 10 };
          api.updateRows([change]);
        },
        [20 + 4 + 6, 20 + 4],
      ],
      [
        "an added row",
        (api) => api.updateRows([makeDoubleRow(4, 5, field, column)]),
        [2 + 4 + 6 + 10, 2 + 4],
      ],
      [
        "a deleted row",
        (api) => {
          const removal = { id: 1, _action: "delete" } as const;
          api.updateRows([removal]);
        },
        [4 + 6, 4 + 6],
      ],
      [
        "a sort",
        (api) => api.setSortModel([{ field: "a", sort: "desc" }]),
        [2 + 4 + 6, 6 + 4],
      ],
      [
        "a filter",
        (api) =>
          api.setFilterModel({
            items: [{ field: "a", operator: ">", value: 1 }],
          }),
        [4 + 6, 4 + 6],
      ],
    ])("adds up the right cells after %s", (_case, change, expected) => {
      const { api, readSums } = doubleTable();
      expect(readSums()).toEqual([2 + 4 + 6, 2 + 4]);

      change(api);

      expect(readSums()).toEqual(expected);
    });
  });
});

describe("a formula that reads a whole column", () => {
  it("gives #CYCLE! in every row of the column that it reads", () => {
    const { read } = setup({
      rows: [1, 2, 3].map((id) => ({
        id,
        a: id,
        f: '=SUM(COLUMN_VALUES("f"))',
      })),
    });

    for (const id of [1, 2, 3]) {
      expect(read(id)).toMatchObject(error("#CYCLE!"));
    }
  });

  it("finds a column that reads itself without a read of the column per row", () => {
    const count = 300;
    let readCount = 0;
    const rows = Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      get f() {
        readCount++;
        return '=SUM(COLUMN_VALUES("f"))';
      },
    }));
    const { read } = setup({ rows });

    const values = rows.map(({ id }) => read(id));

    const cycles = values.filter(
      (value) => isFormulaError(value) && value.code === "#CYCLE!",
    );
    expect(cycles).toHaveLength(count);
    // A read of the column for each row takes at least `count * count` reads.
    expect(readCount).toBeLessThan((count * count) / 4);
  });

  it("gives the sum of another column in every row", () => {
    const { read } = setup({
      rows: [1, 2, 3].map((id) => ({
        id,
        a: id * 10,
        f: '=SUM(COLUMN_VALUES("a"))',
      })),
    });

    expect([1, 2, 3].map((id) => read(id))).toEqual([60, 60, 60]);
  });
});

describe("a computed column that negates 0", () => {
  it("shows 0 without a minus sign", () => {
    const { api } = setup({
      rows: [{ id: 1, a: 0 }],
      initialState: {
        computedColumns: {
          model: [
            {
              field: "negated",
              headerName: "Negated",
              formula: "=-a",
              type: "number",
              numberFormat: { minimumFractionDigits: 2 },
            },
          ],
        },
      },
    });

    // The decimal sign depends on the language of the computer.
    expect(api.getCellParams(1, "negated")?.formattedValue).toMatch(
      /^0[.,]00$/,
    );
  });
});

describe("a typed A1 reference that opens again", () => {
  it.each([
    ["a row outside of the table", "=A99"],
    ["a row of the table", "=A2"],
  ])("is the same text for %s", (_case, typed) => {
    const { api } = setup({
      rows: [1, 2, 3].map((id) => ({ id, a: id, f: null })),
      formulaA1Notation: true,
    });
    const cell = { id: 1, field: "f" };

    const stored = api.toStoredFormula(typed, cell);

    expect(api.toShownFormula(stored, cell)).toBe(typed);
  });
});

describe("a reference to a row by its id", () => {
  it("finds a row whose id is a fraction", () => {
    const { read } = setup({
      rows: [
        { id: 1, a: 3, f: '=REF(COLUMN("a"),ROW(1.5))' },
        { id: 1.5, a: 7, f: null },
      ],
    });

    expect(read(1)).toBe(7);
  });
});

describe("FORMATTED of a lost reference", () => {
  it("gives #REF!", () => {
    expect(evaluate("=FORMATTED(#REF!)")).toMatchObject(error("#REF!"));
  });

  it("lets IFERROR replace the error", () => {
    expect(evaluate("=IFERROR(FORMATTED(#REF!),0)")).toBe(0);
  });
});
