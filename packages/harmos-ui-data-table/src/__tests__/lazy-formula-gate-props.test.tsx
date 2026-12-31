import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The order of the tests matters: the file meets the code of the formulas cold, and the first test
// must not load it.

interface Item {
  id: number;
  price: number;
  total: string;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5, total: "=price*2" },
  { id: 2, price: 7, total: "=price*2" },
];

const PLAIN_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  ...PLAIN_COLUMNS,
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

afterEach(cleanup);

function renderItems() {
  const apiRef = createRef<DataTableApi<Item>>();
  const view = render(
    <DataTable
      label="Items"
      rows={ITEMS}
      columns={PLAIN_COLUMNS}
      apiRef={apiRef}
    />,
  );

  function addFormulaColumn() {
    view.rerender(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
      />,
    );
  }

  return { apiRef, addFormulaColumn };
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

describe("DataTable that gets its first formula through new props", () => {
  it("shows the rows of a table without formulas at once", () => {
    const { apiRef } = renderItems();

    expect(screen.getByRole("gridcell", { name: "5" })).toBeDefined();
    expect(grid().getAttribute("aria-busy")).toBeNull();
    expect(apiRef.current).not.toBeNull();
  });

  it("waits for the code, then shows the results with the sort from before", async () => {
    const { apiRef, addFormulaColumn } = renderItems();
    const api = apiRef.current;
    if (api == null) throw new Error("There is no api.");
    act(() => {
      api.setSortModel([{ field: "price", sort: "desc" }]);
    });

    addFormulaColumn();

    expect(grid().getAttribute("aria-busy")).toBe("true");
    expect(screen.queryAllByRole("gridcell")).toHaveLength(0);
    expect(screen.queryByText("=price*2")).toBeNull();

    await act(async () => {
      await vi.dynamicImportSettled();
    });

    expect(await screen.findByRole("gridcell", { name: "14" })).toBeDefined();
    expect(grid().getAttribute("aria-busy")).toBeNull();
    expect(bodyTexts()).toEqual([
      ["7", "14"],
      ["5", "10"],
    ]);
    expect(apiRef.current).toBe(api);
    expect(api.getSortModel()).toEqual([{ field: "price", sort: "desc" }]);
  });
});
