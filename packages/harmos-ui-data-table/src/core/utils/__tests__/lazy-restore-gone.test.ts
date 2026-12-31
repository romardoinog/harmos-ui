import { afterEach, describe, expect, it, vi } from "vitest";

import { type ComputedColumnsModel } from "../../../features/computed-columns/types";
import { getFormulaRuntime } from "../../../features/formulas/utils/load-formula-runtime";
import { type SortModel } from "../../../features/sorting/types";
import createTable from "../../create-table";
import { setTableGone } from "../restore-state";

// The test meets the code of the formulas cold, so this file loads nothing before it.

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

describe("`restoreState` of a table that is gone when the code arrives", () => {
  it("keeps the state until the table is back", async () => {
    const { table, start } = createTable({
      label: "Items",
      columns: [{ field: "price", type: "number" }],
      rows: [{ id: 1, price: 2 }],
    });
    stops.push(start());
    const sortBefore = table.api.getSortModel();

    setTableGone(table, true);
    table.api.restoreState({
      computedColumns: { model: MODEL },
      sorting: { sortModel: BY_PRICE_DOWN },
    });
    await vi.dynamicImportSettled();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getFormulaRuntime()).not.toBeNull();
    expect(table.api.getSortModel()).toEqual(sortBefore);
    expect(table.api.getComputedColumns()).toEqual([]);

    setTableGone(table, false);

    expect(table.api.getSortModel()).toEqual(BY_PRICE_DOWN);
    expect(table.api.getComputedColumns()).toEqual(MODEL);
  });
});
