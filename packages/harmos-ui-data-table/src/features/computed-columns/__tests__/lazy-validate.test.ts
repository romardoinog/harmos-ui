import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";

// The first test of the file runs the check while the formula code is not loaded.

function setup() {
  return createTable({
    label: "Items",
    columns: [{ field: "price", type: "number" }],
    rows: [{ id: 1, price: 5 }],
  }).table.api;
}

describe("`validateComputedColumn` of a table without formulas", () => {
  it("resolves as valid for a formula that reads a column", async () => {
    const api = setup();

    const result = await api.validateComputedColumn({
      field: "double",
      headerName: "Double",
      formula: "=price*2",
      type: "number",
    });

    expect(result).toEqual({ isValid: true, issues: [] });
  });

  it("resolves with `#REF!` for a formula that names an unknown column", async () => {
    const api = setup();

    const { isValid, issues } = await api.validateComputedColumn({
      field: "double",
      headerName: "Double",
      formula: "=nope*2",
      type: "number",
    });

    expect(isValid).toBe(false);
    expect(issues.map((issue) => issue.code)).toEqual(["#REF!"]);
  });
});
