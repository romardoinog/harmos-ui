import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { loadFormulaEditor } from "../components/editors/use-formula-editor-preload";
import DataTable from "../DataTable";
import loadFormulaRuntime from "../features/formulas/utils/load-formula-runtime";
import { type DataTableColumn } from "../types/column";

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

describe("DataTable with formulas whose code is here before it starts", () => {
  it("shows the results right after the first render, with no waiting table", async () => {
    await loadFormulaRuntime();
    await loadFormulaEditor();

    // The render is not awaited, so a table that suspends would still be the waiting one below.
    render(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);

    const grid = screen.getByRole("grid", { name: "Items" });
    expect(grid.getAttribute("aria-busy")).toBeNull();
    expect(grid.closest("[inert]")).toBeNull();
    expect(screen.getByRole("gridcell", { name: "10" })).toBeDefined();
  });
});
