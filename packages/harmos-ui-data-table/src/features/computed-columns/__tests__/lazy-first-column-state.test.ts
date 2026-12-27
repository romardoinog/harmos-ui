import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { type ComputedColumn } from "../types";

// The order of the tests matters: the file shares one load. The controlled table loads nothing, so
// it runs first and the second test still meets the code cold.

const PROPS: DataTableProps = {
  label: "Items",
  columns: [{ field: "a", type: "number" }],
  rows: [{ id: 1, a: 1 }],
};

const DEFINITION: ComputedColumn = {
  field: "x",
  headerName: "X",
  formula: "=a*2",
  type: "number",
};

/** Records each state of the engine that a subscriber of the table sees. */
function recordEngineStates({ store }: Table) {
  const states: Array<string> = [];
  store.subscribe(() => states.push(store.getState().formulaEngine));
  return states;
}

describe("`addComputedColumn` before the code of the formulas has loaded", () => {
  it("leaves the engine idle if the app keeps the model and adds nothing", async () => {
    const { table } = createTable({ ...PROPS, computedColumns: [] });

    table.api.addComputedColumn(DEFINITION);
    await vi.dynamicImportSettled();

    expect(table.store.getState().formulaEngine).toBe("idle");
    expect(table.api.getComputedColumns()).toEqual([]);
  });

  it("shows subscribers a loading engine from the first change on", async () => {
    const { table } = createTable(PROPS);
    expect(table.store.getState().formulaEngine).toBe("idle");
    const states = recordEngineStates(table);

    table.api.addComputedColumn(DEFINITION);
    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(table.store.getState().formulaEngine).toBe("ready"),
    );

    expect(states[0]).toBe("loading");
    expect(states).not.toContain("idle");
    expect(states.at(-1)).toBe("ready");
  });
});
