import { Activity, createRef, type RefObject, useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type ComputedColumnsModel } from "../features/computed-columns/types";
import { type SortModel } from "../features/sorting/types";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5 },
  { id: 2, price: 7 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
];

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

afterEach(cleanup);

/** An app that restores a saved view and hides the table in the same event. */
function App({ apiRef }: { apiRef: RefObject<DataTableApi<Item> | null> }) {
  const [mode, setMode] = useState<"visible" | "hidden">("visible");

  function restoreAndHide() {
    apiRef.current?.restoreState({
      computedColumns: { model: MODEL },
      sorting: { sortModel: BY_PRICE_DOWN },
    });
    setMode("hidden");
  }

  return (
    <>
      <button type="button" onClick={restoreAndHide}>
        Hide
      </button>
      <button type="button" onClick={() => setMode("visible")}>
        Show
      </button>
      <Activity mode={mode}>
        <DataTable
          label="Items"
          rows={ITEMS}
          columns={COLUMNS}
          apiRef={apiRef}
        />
      </Activity>
    </>
  );
}

describe("`restoreState` of a DataTable that a hidden `Activity` holds", () => {
  it("applies the state when the table is back", async () => {
    const apiRef = createRef<DataTableApi<Item>>();
    render(<App apiRef={apiRef} />);
    const api = apiRef.current;
    if (api == null) throw new Error("The table gave no api.");

    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    await act(async () => {
      await vi.dynamicImportSettled();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // Nothing is restored while the table is gone.
    expect(apiRef.current).toBeNull();
    expect(api.getSortModel()).toEqual([]);
    expect(api.getComputedColumns()).toEqual([]);

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Show" }));
    });

    expect(apiRef.current).toBe(api);
    expect(api.getSortModel()).toEqual(BY_PRICE_DOWN);
    expect(api.getComputedColumns()).toEqual(MODEL);
    expect(screen.getByRole("gridcell", { name: "14" })).toBeDefined();
  });
});
