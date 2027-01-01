import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../core/create-table";
import {
  type FormulaErrorCode,
  type FormulaErrorReason,
  type FormulaFunction,
  type FormulaScalar,
} from "../../features/formulas/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { type DataTableProps } from "../../types/props";
import previewFormula from "./preview-formula";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const ROWS = [
  { id: 7, name: "Apple", price: 10, qty: 2, total: "=price*qty" },
  { id: 8, name: "Banana", price: 5, qty: 4, total: 0 },
  { id: 9, name: "Cherry", price: 8, qty: 1, total: 0 },
];

function setup(props: Partial<DataTableProps> = {}) {
  const { table, start } = createTable({
    label: "Items",
    columns: [
      { field: "name" },
      {
        field: "price",
        type: "number",
        valueFormatter: (value) => `$${String(value)}`,
      },
      { field: "qty", type: "number" },
      { field: "total", type: "number", allowFormulas: true },
    ],
    rows: ROWS,
    ...props,
  });
  start();
  return table;
}

const CELL = { id: 8, field: "total" };

const preview = (text: string, props?: Partial<DataTableProps>) =>
  previewFormula(setup(props), text, CELL);

function error(
  code: FormulaErrorCode,
  message: string,
  reason: FormulaErrorReason,
) {
  return { kind: "error", code, message, reason };
}

const OWN_CELL = error("#CYCLE!", "The formula reads its own cell.", {
  name: "ownCell",
});

describe("the result of a draft", () => {
  it.each<[string, FormulaScalar]>([
    ["=price*qty", 20],
    ['=REF(COLUMN("total"),ROW(7))+1', 21],
    ["=REF(COLUMN_POSITION(1),ROW_POSITION(3))", "Cherry"],
    ["=FORMATTED(price)", "$5"],
    ['=SUM(COLUMN_VALUES("price"))', 23],
    ["=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(3),ROW_TO(2)))", 21],
    [
      "=SUM(RANGE_REF(COLUMN_FROM(ANCHOR(-2)),ROW_FROM(ANCHOR(-1)),COLUMN_TO(ANCHOR(-2)),ROW_TO(ANCHOR(0))))",
      15,
    ],
  ])("is the value that %s would have in the cell", (text, expected) => {
    expect(preview(text)).toBe(expected);
  });

  it("reads an A1 range", () => {
    expect(preview("=SUM(B1:B2)", { formulaA1Notation: true })).toBe(15);
  });

  it("changes no cell", () => {
    const table = setup();

    expect(previewFormula(table, "=price*100", CELL)).toBe(500);

    expect(table.api.getCellValue(8, "total")).toBe(0);
    expect(table.api.getFormulaResult(8, "total")).toBeNull();
  });

  it("tells a function of the app the cell of the draft", () => {
    const where: FormulaFunction = {
      functionName: "WHERE",
      minArgs: 0,
      maxArgs: 0,
      apply: (_args, { currentCell: { id, field } }) => `${id} ${field}`,
    };

    expect(preview("=WHERE()", { formulaFunctions: [where] })).toBe("8 total");
  });
});

describe("the error of a draft", () => {
  it.each<[string, ReturnType<typeof error>]>([
    [
      "=price*(",
      error("#ERROR!", "The formula is not complete.", { name: "incomplete" }),
    ],
    ["=total+1", OWN_CELL],
    ['=REF(COLUMN("total"),ROW(8))', OWN_CELL],
    ['=SUM(COLUMN_VALUES("total"))', OWN_CELL],
    [
      "=missing",
      error("#REF!", "There is no column missing.", {
        name: "noColumn",
        field: "missing",
      }),
    ],
    [
      '=SUM(COLUMN_VALUES("gone"))',
      error("#REF!", "There is no column gone.", {
        name: "noColumn",
        field: "gone",
      }),
    ],
    [
      "=REF(COLUMN_POSITION(2),ROW_POSITION(9))",
      error("#REF!", "There is no cell at this position.", { name: "noCell" }),
    ],
    [
      "=SUM(RANGE_REF(COLUMN_FROM(ANCHOR(-2)),ROW_FROM(ANCHOR(-5)),COLUMN_TO(ANCHOR(-2)),ROW_TO(ANCHOR(0))))",
      error("#REF!", "The range leaves the table.", { name: "rangeOutside" }),
    ],
  ])("says what is wrong with %s", (text, expected) => {
    expect(preview(text)).toEqual(expected);
  });
});

describe("a draft without a preview", () => {
  const countPrices = (rowCount: number) =>
    preview('=COUNT(COLUMN_VALUES("price"))', {
      rows: Array.from({ length: rowCount }, (_, index) => ({
        id: index + 1,
        price: 1,
      })),
    });

  it("reads more than 10000 cells", () => {
    expect(countPrices(10_000)).toBe(10_000);
    expect(countPrices(10_001)).toBeUndefined();
  });

  it.each<[string, Partial<DataTableProps>]>([
    [
      "with a data source",
      { dataSource: { getRows: () => Promise.resolve({ rows: [] }) } },
    ],
    [
      "while a pivot is active",
      {
        initialState: {
          pivoting: {
            active: true,
            model: {
              rows: [{ field: "name" }],
              columns: [],
              values: [{ field: "price", aggFunc: "sum" }],
            },
          },
        },
      },
    ],
  ])("stands in a table %s", (_case, props) => {
    expect(preview("=1+1", props)).toBeUndefined();
  });
});
