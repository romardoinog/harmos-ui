import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";

// Vitest gives this file its own modules, so the code of the formulas is not loaded when the test
// starts.

describe("`getDataAsCsv` while the code of the formulas loads", () => {
  it("has the formula results and the computed column", async () => {
    const { table } = createTable({
      label: "Items",
      columns: [
        { field: "price", headerName: "Price", type: "number" },
        {
          field: "total",
          headerName: "Total",
          type: "number",
          allowFormulas: true,
        },
      ],
      rows: [{ id: 1, price: 5, total: "=price*2" }],
      initialState: {
        computedColumns: {
          model: [
            {
              field: "triple",
              headerName: "Triple",
              formula: "=price*3",
              type: "number",
            },
          ],
        },
      },
    });
    expect(table.store.getState().formulaEngine).toBe("loading");

    const text = await table.api.getDataAsCsv();

    const [titles = "", values = ""] = text.split("\r\n");
    expect(titles.split(",")).toContain("Triple");
    expect(values.split(",")).toContain("10");
    expect(values.split(",")).toContain("15");
    expect(text).not.toContain("=price");
  });
});
