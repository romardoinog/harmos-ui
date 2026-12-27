import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../utils/load-formula-runtime";

// The order of the tests matters: the file shares one load, and the first tests meet it cold.

const ROWS = [{ id: 1, price: 5, total: "=price*2" }];

const PLAIN_COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "price", type: "number" },
];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  ...PLAIN_COLUMNS,
  { field: "total", allowFormulas: true },
];

const PLAIN: DataTableProps = {
  label: "Items",
  columns: PLAIN_COLUMNS,
  rows: ROWS,
};

const WITH_FORMULAS: DataTableProps = {
  label: "Items",
  columns: COLUMNS,
  rows: ROWS,
};

const CELL = { id: 1, field: "total" };

describe("formula engine that loads on demand", () => {
  it("stays idle in a table without formulas", async () => {
    const { table } = createTable(PLAIN);
    expect(table.store.getState().formulaEngine).toBe("idle");

    await vi.dynamicImportSettled();

    expect(table.store.getState().formulaEngine).toBe("idle");
  });

  it("keeps each formula a text until the engine is ready, then computes it", async () => {
    const { table } = createTable(WITH_FORMULAS);
    const { api, store } = table;

    expect(store.getState().formulaEngine).toBe("loading");
    expect(api.getFormulaResult(1, "total")).toBeNull();
    expect(api.getCellValue(1, "total")).toBe("=price*2");
    expect(api.toShownFormula("=price*2", CELL)).toBe("=price*2");
    expect(api.toStoredFormula("=price*2", CELL)).toBe("=price*2");
    expect(api.shiftFormula("=price*2", CELL, CELL)).toBe("=price*2");

    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(store.getState().formulaEngine).toBe("ready"),
    );

    expect(api.getCellValue(1, "total")).toBe(10);
    expect(api.getFormulaResult(1, "total")).toEqual({
      source: "=price*2",
      value: 10,
    });
  });

  it("computes at once in a table that starts after the load", async () => {
    await loadFormulaRuntime();

    const { table } = createTable(WITH_FORMULAS);

    expect(table.store.getState().formulaEngine).toBe("ready");
    expect(table.api.getCellValue(1, "total")).toBe(10);
  });

  it("starts ready in a table without formulas after the load", async () => {
    await loadFormulaRuntime();

    const { table } = createTable(PLAIN);

    expect(table.store.getState().formulaEngine).toBe("ready");
  });
});
