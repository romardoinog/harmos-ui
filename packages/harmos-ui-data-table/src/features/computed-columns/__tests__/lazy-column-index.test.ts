import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";
import { type ComputedColumn } from "../types";

// The order of the tests matters: the file shares one load, and the first test meets it cold.

const PROPS: DataTableProps = {
  label: "Items",
  columns: [
    { field: "a", type: "number" },
    { field: "b", type: "number" },
    { field: "c", type: "number" },
  ],
  rows: [{ id: 1, a: 1, b: 2, c: 3 }],
};

const DEFINITION: ComputedColumn = {
  field: "x",
  headerName: "X",
  formula: "=a*2",
  type: "number",
};

// Created when the file loads, so it starts before the code of the formulas is here.
const { table: EARLY_TABLE } = createTable(PROPS);

const fieldsOf = ({ api }: Table) =>
  api.getAllColumns().map((column) => column.field);

/** Records each state of the engine that a subscriber of the table sees. */
function recordEngineStates({ store }: Table) {
  const states: Array<string> = [];
  store.subscribe(() => states.push(store.getState().formulaEngine));
  return states;
}

describe("`addComputedColumn` with a `columnIndex` as the first formula", () => {
  it("places the column when the code still has to load", async () => {
    const { table } = createTable(PROPS);

    table.api.addComputedColumn(DEFINITION, { columnIndex: 1 });
    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(table.store.getState().formulaEngine).toBe("ready"),
    );

    expect(fieldsOf(table)).toEqual(["a", "x", "b", "c"]);
  });

  it("places the column at once in a table that starts after the load", async () => {
    await loadFormulaRuntime();
    const { table } = createTable(PROPS);
    const states = recordEngineStates(table);

    table.api.addComputedColumn(DEFINITION, { columnIndex: 1 });

    expect(fieldsOf(table)).toEqual(["a", "x", "b", "c"]);
    expect(table.store.getState().formulaEngine).toBe("ready");
    expect(states).not.toContain("loading");
  });

  it("gets ready without a load in a table that started before the load", async () => {
    await loadFormulaRuntime();
    expect(EARLY_TABLE.store.getState().formulaEngine).toBe("idle");
    const states = recordEngineStates(EARLY_TABLE);

    EARLY_TABLE.api.addComputedColumn(DEFINITION, { columnIndex: 1 });

    expect(EARLY_TABLE.store.getState().formulaEngine).toBe("ready");
    expect(states).not.toContain("loading");
    expect(fieldsOf(EARLY_TABLE)).toEqual(["a", "x", "b", "c"]);
    expect(EARLY_TABLE.api.getCellValue(1, "x")).toBe(2);
  });
});
