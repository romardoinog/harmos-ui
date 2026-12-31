import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";

// Vitest gives this file its own modules, so the engine is not loaded when the test starts.

describe("new props with a formula column before the engine has loaded", () => {
  it("loads the engine and then computes the new column", async () => {
    const props: DataTableProps = {
      label: "Items",
      columns: [{ field: "price", type: "number" }],
      rows: [{ id: 1, price: 5, total: "=price*2" }],
    };
    const { table, updateProps } = createTable(props);
    const { api, store } = table;
    expect(store.getState().formulaEngine).toBe("idle");

    updateProps({
      ...props,
      columns: [...props.columns, { field: "total", allowFormulas: true }],
    });

    expect(store.getState().formulaEngine).toBe("loading");
    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(store.getState().formulaEngine).toBe("ready"),
    );
    expect(api.getCellValue(1, "total")).toBe(10);
  });
});
