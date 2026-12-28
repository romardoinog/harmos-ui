import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "./load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** The columns are A to D, and the rows 7, 8 and 9 stand at the positions 1, 2 and 3. */
function setup(props: Partial<DataTableProps> = {}) {
  const { table, start } = createTable({
    label: "Items",
    columns: [
      { field: "name" },
      { field: "price", type: "number" },
      { field: "qty", type: "number" },
      { field: "total", type: "number", allowFormulas: true },
    ],
    rows: [
      { id: 7, name: "Apple", price: 10, qty: 2 },
      { id: 8, name: "Banana", price: 5, qty: 4 },
      { id: 9, name: "Cherry", price: 8, qty: 1 },
    ],
    formulaA1Notation: true,
    ...props,
  });
  start();
  return table.api;
}

const CELL = { id: 7, field: "total" };

const HIDDEN: Partial<DataTableProps> = {
  initialState: {
    columns: { columnVisibilityModel: { qty: false } },
    filter: {
      filterModel: { items: [{ field: "price", operator: "<", value: 10 }] },
    },
  },
};

describe("toStoredFormula", () => {
  it.each<[string, string]>([
    [
      "=SUM(B1:$C$2)",
      "=SUM(RANGE_REF(COLUMN_FROM(ANCHOR(-2)),ROW_FROM(ANCHOR(0)),COLUMN_TO(FIXED(3)),ROW_TO(FIXED(2))))",
    ],
    ["=b2", '=REF(COLUMN("price"),ROW(8))'],
    ['="B2"&B2', '="B2"&REF(COLUMN("price"),ROW(8))'],
    ["= B2 *2", '= REF(COLUMN("price"),ROW(8)) *2'],
    // A person can correct these later, so the typed text stays.
    ["=B1+", "=B1+"],
    ["=Z1", "=Z1"],
    ["=SUM(ZZ:ZZ)", "=SUM(ZZ:ZZ)"],
  ])("stores %s as %s", (typed, stored) => {
    expect(setup().toStoredFormula(typed, CELL)).toBe(stored);
  });

  it("keeps the positions of a range in a pinned row", () => {
    const api = setup({ pinnedRows: { top: [{ id: 1, name: "All" }] } });
    // The pinned row stands at position 1, so the data starts at `B2`.
    const stored = api.toStoredFormula("=SUM(B2:B4)", {
      id: 1,
      field: "total",
    });

    expect(stored).toBe(
      "=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(2),COLUMN_TO(2),ROW_TO(4)))",
    );
  });
});

describe("toShownFormula", () => {
  const WINDOW =
    "=SUM(RANGE_REF(COLUMN_FROM(ANCHOR(-2)),ROW_FROM(ANCHOR(-1)),COLUMN_TO(ANCHOR(-2)),ROW_TO(ANCHOR(0))))";

  it.each<[string, number, string]>([
    ['=SUM(COLUMN_VALUES("price"))', 7, "=SUM(B:B)"],
    ['=FORMATTED(REF(COLUMN("price"),ROW(9)))', 7, "=FORMATTED(B3)"],
    [WINDOW, 8, "=SUM(B1:B2)"],
    // The window starts above the first row, which A1 cannot say.
    [WINDOW, 7, WINDOW],
    [
      "=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(3),ROW_TO(2)))",
      7,
      "=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(3),ROW_TO(2)))",
    ],
    ["=SUM(B:B)", 7, "=SUM(B:B)"],
    ["=price*(", 7, "=price*("],
  ])("shows %s in the row %i as %s", (stored, id, shown) => {
    expect(setup().toShownFormula(stored, { id, field: "total" })).toBe(shown);
  });

  it.each([
    ["row", '=REF(COLUMN("price"),ROW(7))'],
    ["column", '=REF(COLUMN("qty"),ROW(8))'],
    ["whole column", '=SUM(COLUMN_VALUES("qty"))'],
  ])("keeps the stored text for a %s that does not show", (_part, stored) => {
    const api = setup(HIDDEN);

    expect(api.toShownFormula(stored, { id: 8, field: "total" })).toBe(stored);
  });
});
