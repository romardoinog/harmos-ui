import { describe, expect, it, vi } from "vitest";

import { type ComputedColumnsModel } from "../../../features/computed-columns/types";
import { type DataSource } from "../../../features/data-source/types";
import { type SortModel } from "../../../features/sorting/types";
import createTable from "../../create-table";

// The test meets the code of the formulas cold, so this file loads nothing before it.

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

describe("`restoreState` of a table with a data source and computed columns", () => {
  it("applies the state in the call", async () => {
    const getRows = vi
      .fn<DataSource["getRows"]>()
      .mockResolvedValue({ rows: [{ id: 1, price: 2 }], rowCount: 1 });
    const { table, start } = createTable({
      label: "Items",
      columns: [{ field: "price", type: "number" }],
      dataSource: { getRows },
    });
    const stop = start();

    table.api.restoreState({
      computedColumns: { model: MODEL },
      sorting: { sortModel: BY_PRICE_DOWN },
    });

    expect(table.api.getSortModel()).toEqual(BY_PRICE_DOWN);
    expect(table.api.getComputedColumns()).toEqual(MODEL);

    stop();
    await vi.dynamicImportSettled();
  });
});
