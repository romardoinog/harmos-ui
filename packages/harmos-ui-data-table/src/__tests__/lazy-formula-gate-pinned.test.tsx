import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type PinnedRows } from "../features/row-layout/types";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number | string;
  price: number;
  total: string;
}

const ITEMS: ReadonlyArray<Item> = [{ id: 1, price: 5, total: "=price*2" }];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

const PINNED: PinnedRows<Item> = {
  bottom: [{ id: "sum", price: 9, total: "=price*3" }],
};

afterEach(cleanup);

describe("A pinned row of a DataTable that waits for the code of its formulas", () => {
  it("shows only after the load, with the result of its formula", async () => {
    render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        pinnedRows={PINNED}
      />,
    );

    const waiting = screen.getByRole("grid", { name: "Items" });
    expect(waiting.getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByText("=price*3")).toBeNull();
    expect(screen.queryByText("9")).toBeNull();

    await act(async () => {
      await vi.dynamicImportSettled();
    });

    expect(await screen.findByRole("gridcell", { name: "27" })).toBeDefined();
    expect(screen.getByRole("gridcell", { name: "9" })).toBeDefined();
    expect(screen.queryByText("=price*3")).toBeNull();
  });
});
