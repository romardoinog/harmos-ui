import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataSource } from "../features/data-source/types";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

interface Item {
  id: number;
  price: number;
  total: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

afterEach(cleanup);

describe("DataTable with a data source and a formula column", () => {
  it("asks for its rows without waiting for the code of the formulas", async () => {
    const getRows = vi.fn<DataSource<Item>["getRows"]>().mockResolvedValue({
      rows: [
        { id: 1, price: 5, total: 10 },
        { id: 2, price: 6, total: 12 },
      ],
      rowCount: 2,
    });
    const dataSource: DataSource<Item> = { getRows };

    render(
      <DataTable label="Items" columns={COLUMNS} dataSource={dataSource} />,
    );

    // Nothing is awaited before this line, so no dynamic import has settled.
    expect(getRows).toHaveBeenCalled();

    await act(async () => {
      await vi.dynamicImportSettled();
    });
  });
});
