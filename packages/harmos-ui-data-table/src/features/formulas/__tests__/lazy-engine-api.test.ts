import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";

// Vitest gives this file its own modules, so the engine is not loaded when the test starts.

describe("`addComputedColumn` before the engine has loaded", () => {
  it("loads the engine and then computes the new column", async () => {
    const { table } = createTable({
      label: "Items",
      columns: [{ field: "price", type: "number" }],
      rows: [{ id: 1, price: 5 }],
    });
    const { api, store } = table;
    expect(store.getState().formulaEngine).toBe("idle");

    api.addComputedColumn({
      field: "double",
      headerName: "Double",
      formula: "=price*2",
      type: "number",
    });

    expect(store.getState().formulaEngine).toBe("loading");
    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(store.getState().formulaEngine).toBe("ready"),
    );
    expect(api.getCellValue(1, "double")).toBe(10);
  });
});
