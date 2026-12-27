import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
  total: string;
}

const ITEMS: ReadonlyArray<Item> = [{ id: 1, price: 5, total: "=price*2" }];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

afterEach(cleanup);

describe("DataTable with formulas before their code has loaded", () => {
  it("shows a busy table without rows or api, and then the results", async () => {
    const apiRef = createRef<DataTableApi<Item>>();

    render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
      />,
    );

    const waiting = screen.getByRole("grid", { name: "Items" });
    expect(waiting.getAttribute("aria-busy")).toBe("true");
    expect(
      within(waiting).getByRole("columnheader", { name: /^Total\b/ }),
    ).toBeDefined();
    expect(within(waiting).queryAllByRole("gridcell")).toHaveLength(0);
    expect(screen.queryByText("=price*2")).toBeNull();
    expect(apiRef.current).toBeNull();

    await act(async () => {
      await vi.dynamicImportSettled();
    });

    expect(await screen.findByRole("gridcell", { name: "10" })).toBeDefined();
    const grid = screen.getByRole("grid", { name: "Items" });
    expect(grid.getAttribute("aria-busy")).toBeNull();
    expect(apiRef.current?.getCellValue(1, "total")).toBe(10);
  });
});
