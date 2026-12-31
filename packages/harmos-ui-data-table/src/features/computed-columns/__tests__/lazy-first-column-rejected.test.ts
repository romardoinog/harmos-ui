import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type ComputedColumn, type ComputedColumnsModel } from "../types";

// The test meets the code of the formulas cold, so this file loads nothing before it.

const DEFINITION: ComputedColumn = {
  field: "x",
  headerName: "X",
  formula: "=a*2",
  type: "number",
};

describe("The first computed column, which the app removes in its callback", () => {
  it("leaves the engine idle", async () => {
    const onComputedColumnsChange =
      vi.fn<(model: ComputedColumnsModel) => void>();
    const { table } = createTable({
      label: "Items",
      columns: [{ field: "a", type: "number" }],
      rows: [{ id: 1, a: 1 }],
      onComputedColumnsChange,
    });
    onComputedColumnsChange.mockImplementation((model) => {
      // Only a model with a column, or the callback would call itself without an end.
      if (model.length > 0) table.api.setComputedColumns([]);
    });
    const { getState, subscribe } = table.store;
    const states: Array<string> = [];
    subscribe(() => states.push(getState().formulaEngine));

    table.api.addComputedColumn(DEFINITION);

    expect(onComputedColumnsChange).toHaveBeenCalledWith([DEFINITION]);
    expect(table.api.getComputedColumns()).toEqual([]);
    expect(getState().formulaEngine).toBe("idle");
    expect(states).not.toContain("loading");

    await vi.dynamicImportSettled();
    expect(getState().formulaEngine).toBe("idle");
  });
});
