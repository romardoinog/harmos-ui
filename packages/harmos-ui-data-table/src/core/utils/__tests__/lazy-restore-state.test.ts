import { afterEach, describe, expect, it, vi } from "vitest";

import { type ComputedColumnsModel } from "../../../features/computed-columns/types";
import { type FilterModel } from "../../../features/filtering/types";
import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { type SortModel } from "../../../features/sorting/types";
import { type DataTableProps } from "../../../types/props";
import { type DataTableInitialState } from "../../../types/state";
import createTable from "../../create-table";

// The order of the tests matters: the file shares one load. The first two tests meet it cold, and
// the sort-only one runs first because it must not need the code.

const PROPS: DataTableProps = {
  label: "Items",
  columns: [{ field: "price", type: "number" }],
  rows: [2, 8, 3, 9, 10, 4, 7].map((price, index) => ({
    id: index + 1,
    price,
  })),
  pageSizeOptions: [2],
};

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

// The rows 2, 4, 5 and 7 pass, so the second page of two holds the rows 5 and 7.
const FILTER: FilterModel = {
  items: [{ field: "x", operator: ">", value: 11 }],
};

const PAGE = { page: 1, pageSize: 2 };

const SAVED: DataTableInitialState = {
  computedColumns: { model: MODEL },
  filter: { filterModel: FILTER },
  pagination: { paginationModel: PAGE },
  rowSelection: { model: { type: "include", ids: [7] } },
};

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

/** Creates a started table, so it drops a selected row that the filter hides. */
function startTable() {
  const controller = createTable(PROPS);
  stops.push(controller.start());
  return controller.table;
}

describe("`restoreState` before the code of the formulas has loaded", () => {
  it("applies a state without computed columns in the call", () => {
    const table = startTable();

    table.api.restoreState({ sorting: { sortModel: BY_PRICE_DOWN } });

    expect(table.api.getSortModel()).toEqual(BY_PRICE_DOWN);
  });

  it("applies a state with computed columns after the load", async () => {
    const table = startTable();
    const filterBefore = table.api.getFilterModel();
    const pageBefore = table.api.getPaginationModel();

    table.api.restoreState(SAVED);

    expect(table.api.getComputedColumns()).toEqual([]);
    expect(table.api.getFilterModel()).toEqual(filterBefore);
    expect(table.api.getPaginationModel()).toEqual(pageBefore);
    expect(table.api.getRowSelectionModel().ids.size).toBe(0);

    await vi.dynamicImportSettled();
    await vi.waitFor(() =>
      expect(table.api.getComputedColumns()).toEqual(MODEL),
    );

    expect([...table.api.getRowSelectionModel().ids]).toEqual([7]);
    expect(table.api.getPaginationModel()).toEqual(PAGE);
    expect(table.api.getFilterModel()).toEqual(FILTER);
    expect(table.api.getCellValue(7, "x")).toBe(14);
  });

  it("applies a state with computed columns in the call after the load", async () => {
    await loadFormulaRuntime();
    const table = startTable();

    table.api.restoreState(SAVED);

    expect(table.api.getComputedColumns()).toEqual(MODEL);
    expect([...table.api.getRowSelectionModel().ids]).toEqual([7]);
    expect(table.api.getPaginationModel()).toEqual(PAGE);
    expect(table.api.getFilterModel()).toEqual(FILTER);
    expect(table.api.getCellValue(7, "x")).toBe(14);
  });
});
