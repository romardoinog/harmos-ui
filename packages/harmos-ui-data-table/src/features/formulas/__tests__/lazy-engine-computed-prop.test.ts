import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";

// Vitest gives this file its own modules, so the engine is not loaded when the test starts.

describe("`computedColumns` prop before the engine has loaded", () => {
  it("loads the engine and then adds the column and its values", async () => {
    const { table } = createTable({
      label: "Items",
      columns: [{ field: "price", type: "number" }],
      rows: [{ id: 1, price: 5 }],
      computedColumns: [
        {
          field: "double",
          headerName: "Double",
          formula: "=price*2",
          type: "number",
        },
      ],
    });
    const { api, store } = table;

    expect(store.getState().formulaEngine).toBe("loading");
    expect(api.getColumn("double")).toBeNull();

    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(store.getState().formulaEngine).toBe("ready"),
    );

    expect(api.getCellValue(1, "double")).toBe(10);
  });
});
