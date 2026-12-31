import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
  total: string;
  secret: string;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5, total: "=price*2", secret: "hidden" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
  { field: "secret", headerName: "Secret" },
];

afterEach(cleanup);

describe("The frame of a DataTable that waits for the code of its formulas", () => {
  it("is inert, keeps a hidden column hidden and calls nothing of the app", async () => {
    const callbacks = {
      onColumnVisibilityModelChange: vi.fn(),
      onStateChange: vi.fn(),
      onPaginationModelChange: vi.fn(),
      onSortModelChange: vi.fn(),
      onFilterModelChange: vi.fn(),
    };

    render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        columnVisibilityModel={{ secret: false }}
        checkboxSelection
        showToolbar
        {...callbacks}
      />,
    );

    const waiting = screen.getByRole("grid", { name: "Items" });
    expect(waiting.getAttribute("aria-busy")).toBe("true");
    expect(waiting.closest("[inert]")).not.toBeNull();
    expect(
      within(waiting).getByRole("columnheader", { name: /^Total\b/ }),
    ).toBeDefined();
    expect(within(waiting).getByRole("checkbox")).toBeDefined();
    expect(
      within(waiting).queryByRole("columnheader", { name: /^Secret\b/ }),
    ).toBeNull();
    for (const callback of Object.values(callbacks)) {
      expect(callback).not.toHaveBeenCalled();
    }

    await act(async () => {
      await vi.dynamicImportSettled();
    });
    expect(await screen.findByRole("gridcell", { name: "10" })).toBeDefined();

    const grid = screen.getByRole("grid", { name: "Items" });
    expect(grid.closest("[inert]")).toBeNull();
    expect(
      within(grid).getByRole("columnheader", { name: /^Total\b/ }),
    ).toBeDefined();
    expect(
      within(grid).queryByRole("columnheader", { name: /^Secret\b/ }),
    ).toBeNull();
  });
});
