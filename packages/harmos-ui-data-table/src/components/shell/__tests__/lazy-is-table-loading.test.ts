import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import isTableLoading from "../../../core/utils/is-table-loading";
import { type DataSource } from "../../../features/data-source/types";
import { ROOT_ROW_ID } from "../../../features/rows/types";
import { type DataTableColumn } from "../../../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "price", type: "number" },
  { field: "total", type: "number", allowFormulas: true },
];

const ROWS = [
  { id: 1, price: 5, total: 10 },
  { id: 2, price: 6, total: 12 },
];

describe("`isTableLoading` while the code of the formulas loads", () => {
  it("is busy with `rows`, and not with a data source that has its rows", async () => {
    const ownRows = createTable({
      label: "Items",
      columns: COLUMNS,
      rows: ROWS,
    });
    expect(ownRows.table.store.getState().formulaEngine).toBe("loading");
    expect(isTableLoading(ownRows.table)).toBe(true);

    const getRows = vi
      .fn<DataSource["getRows"]>()
      .mockResolvedValue({ rows: ROWS, rowCount: 2 });
    const { table, start } = createTable({
      label: "Items",
      columns: COLUMNS,
      dataSource: { getRows },
    });
    const stop = start();
    const { getState } = table.store;

    expect(getState().formulaEngine).toBe("loading");
    // Only microtasks, so the dynamic import of the formula code cannot settle meanwhile.
    for (let turn = 0; turn < 50; turn++) {
      if (!getState().loadingBranches.has(ROOT_ROW_ID)) break;
      await Promise.resolve();
    }

    expect(table.selectors.pageRowIds()).toEqual([1, 2]);
    expect(getState().formulaEngine).toBe("loading");
    expect(isTableLoading(table)).toBe(false);

    stop();
    await vi.dynamicImportSettled();
  });
});
