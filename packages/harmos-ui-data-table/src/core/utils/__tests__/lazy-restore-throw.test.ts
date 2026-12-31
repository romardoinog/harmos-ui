import { afterEach, describe, expect, it, vi } from "vitest";

import { type ComputedColumnsModel } from "../../../features/computed-columns/types";
import { type SortModel } from "../../../features/sorting/types";
import createTable from "../../create-table";

// The test meets the code of the formulas cold, so this file loads nothing before it.

const MODEL: ComputedColumnsModel = [
  { field: "x", headerName: "X", formula: "=price*2", type: "number" },
];

const BY_PRICE_DOWN: SortModel = [{ field: "price", sort: "desc" }];

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.restoreAllMocks();
});

describe("A waiting state whose restore throws", () => {
  it("logs the error and still applies the next state", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const failure = new Error("The callback of the app failed.");
    const onSortModelChange = vi
      .fn<(model: SortModel) => void>()
      .mockImplementationOnce(() => {
        throw failure;
      });
    const { table, start } = createTable({
      label: "Items",
      columns: [{ field: "price", type: "number" }],
      rows: [{ id: 1, price: 2 }],
      sortModel: [],
      onSortModelChange,
    });
    stops.push(start());

    table.api.restoreState({
      computedColumns: { model: MODEL },
      sorting: { sortModel: BY_PRICE_DOWN },
    });
    table.api.restoreState({ density: "compact" });
    expect(onSortModelChange).not.toHaveBeenCalled();

    await vi.dynamicImportSettled();
    await vi.waitFor(() => expect(table.api.getDensity()).toBe("compact"));

    expect(onSortModelChange).toHaveBeenCalledWith(BY_PRICE_DOWN);
    expect(consoleError).toHaveBeenCalledWith(failure);
  });
});
