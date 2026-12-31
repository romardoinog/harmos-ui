import { afterEach, describe, expect, it, vi } from "vitest";

import { type ComputedColumnsModel } from "../../../features/computed-columns/types";
import { type SortModel } from "../../../features/sorting/types";
import { type DataTableProps } from "../../../types/props";
import createTable from "../../create-table";

// The test meets the code of the formulas cold, so this file loads nothing before it.

const PROPS: DataTableProps = {
  label: "Items",
  columns: [{ field: "price", type: "number" }],
  rows: [
    { id: 1, price: 2 },
    { id: 2, price: 8 },
  ],
};

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const FIRST_SORT: SortModel = [{ field: "price", sort: "asc" }];
const LAST_SORT: SortModel = [{ field: "price", sort: "desc" }];

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

describe("`restoreState` while an earlier state waits for the code of the formulas", () => {
  it("applies the states in the order of the calls", async () => {
    const { table, start } = createTable(PROPS);
    stops.push(start());
    const sortBefore = table.api.getSortModel();

    table.api.restoreState({
      computedColumns: { model: MODEL },
      sorting: { sortModel: FIRST_SORT },
    });
    table.api.restoreState({ sorting: { sortModel: LAST_SORT } });

    expect(table.api.getSortModel()).toEqual(sortBefore);

    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(table.api.getComputedColumns()).toEqual(MODEL),
    );

    expect(table.api.getSortModel()).toEqual(LAST_SORT);
  });
});
