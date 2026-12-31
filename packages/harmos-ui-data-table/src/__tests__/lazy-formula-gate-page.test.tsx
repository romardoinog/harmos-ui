import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type PaginationModel } from "../features/pagination/types";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
  total: string;
}

// The totals are 48 to 58. The first one and the second one do not pass the filter.
const ITEMS: ReadonlyArray<Item> = [24, 25, 26, 27, 28, 29].map(
  (price, index) => ({ id: index + 1, price, total: "=price*2" }),
);

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

afterEach(cleanup);

describe("DataTable that restores a page of filtered formula results", () => {
  it("keeps the second page and reports no page change", async () => {
    const apiRef = createRef<DataTableApi<Item>>();
    const onPaginationModelChange = vi.fn<(model: PaginationModel) => void>();

    render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        pageSizeOptions={[2]}
        initialState={{
          pagination: { paginationModel: { page: 1, pageSize: 2 } },
          filter: {
            filterModel: {
              items: [{ field: "total", operator: ">", value: 50 }],
            },
          },
        }}
        onPaginationModelChange={onPaginationModelChange}
      />,
    );

    expect(onPaginationModelChange).not.toHaveBeenCalled();

    await act(async () => {
      await vi.dynamicImportSettled();
    });
    expect(await screen.findByRole("gridcell", { name: "56" })).toBeDefined();

    const grid = screen.getByRole("grid", { name: "Items" });
    // The first row of the grid is the title row.
    const shownRows = within(grid)
      .getAllByRole("row")
      .slice(1)
      .map((row) =>
        within(row)
          .getAllByRole("gridcell")
          .map((cell) => cell.textContent),
      );
    expect(shownRows).toHaveLength(2);
    expect(shownRows).toContainEqual(["28", "56"]);
    expect(shownRows).toContainEqual(["29", "58"]);
    expect(apiRef.current?.getPaginationModel()).toEqual({
      page: 1,
      pageSize: 2,
    });
    expect(onPaginationModelChange).not.toHaveBeenCalled();
  });
});
