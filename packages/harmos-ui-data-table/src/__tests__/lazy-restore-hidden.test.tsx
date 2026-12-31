import { createRef, type RefObject, useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type ComputedColumnsModel } from "../features/computed-columns/types";
import { type FilterModel } from "../features/filtering/types";
import { type SortModel } from "../features/sorting/types";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";
import { type DataTableInitialState } from "../types/state";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5 },
  { id: 2, price: 7 },
  { id: 3, price: 1 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
];

const NO_MODEL: ComputedColumnsModel = [];

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

const ABOVE_ONE: FilterModel = {
  items: [{ field: "price", operator: ">", value: 1 }],
};

const SAVED: DataTableInitialState = {
  computedColumns: { model: MODEL },
  sorting: { sortModel: BY_PRICE_DOWN },
  filter: { filterModel: ABOVE_ONE },
};

afterEach(cleanup);

/** An app that keeps the computed columns, and restores a saved view in one event. */
function App({ apiRef }: { apiRef: RefObject<DataTableApi<Item> | null> }) {
  const [model, setModel] = useState<ComputedColumnsModel>(NO_MODEL);

  function restoreSaved() {
    setModel(MODEL);
    apiRef.current?.restoreState(SAVED);
  }

  return (
    <>
      <button type="button" onClick={restoreSaved}>
        Restore
      </button>
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        computedColumns={model}
        onComputedColumnsChange={setModel}
      />
    </>
  );
}

const grid = () => screen.getByRole("grid", { name: "Items" });

/** The texts of the cells of each row. The first row of the grid is the title row. */
const bodyTexts = () =>
  within(grid())
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("gridcell")
        .map((cell) => cell.textContent),
    );

describe("`restoreState` of a DataTable that React hides for the wait", () => {
  it("applies the whole state after the load", async () => {
    const apiRef = createRef<DataTableApi<Item>>();
    render(<App apiRef={apiRef} />);
    expect(apiRef.current).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Restore" }));

    // The waiting table stands in for the real one, which is hidden and still mounted.
    expect(grid().closest("[inert]")).not.toBeNull();
    expect(apiRef.current).toBeNull();

    await act(async () => {
      await vi.dynamicImportSettled();
    });

    expect(await screen.findByRole("gridcell", { name: "14" })).toBeDefined();
    expect(grid().closest("[inert]")).toBeNull();
    expect(apiRef.current).not.toBeNull();
    expect(apiRef.current?.getSortModel()).toEqual(BY_PRICE_DOWN);
    expect(apiRef.current?.getFilterModel()).toEqual(ABOVE_ONE);
    expect(apiRef.current?.getComputedColumns()).toEqual(MODEL);
    expect(bodyTexts()).toEqual([
      ["7", "14"],
      ["5", "10"],
    ]);
  });
});
