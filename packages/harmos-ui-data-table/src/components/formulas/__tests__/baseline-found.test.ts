import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import previewFormula from "../preview-formula";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** Computes the draft of a formula in the cell `result` of row 1. */
function preview(formula: string) {
  const { table } = createTable({
    label: "Items",
    columns: [
      {
        field: "price",
        type: "number",
        valueFormatter: (value) => `$${String(value)}`,
      },
      { field: "bad", type: "number", allowFormulas: true },
      { field: "result", allowFormulas: true },
    ],
    rows: [{ id: 1, price: 10, bad: "=1/0", result: null }],
  });
  return previewFormula(table, formula, { id: 1, field: "result" });
}

describe("the preview of a formula", () => {
  it("is #REF! if the formula reads a row that does not exist", () => {
    expect(preview('=REF(COLUMN("price"),ROW(99))+1')).toMatchObject({
      kind: "error",
      code: "#REF!",
    });
  });

  it("passes the error of a cell through FORMATTED", () => {
    expect(preview("=IFERROR(FORMATTED(bad),7)")).toBe(7);
  });

  it("reads the shown text of a cell with FORMATTED", () => {
    expect(preview("=FORMATTED(price)")).toBe("$10");
  });
});
