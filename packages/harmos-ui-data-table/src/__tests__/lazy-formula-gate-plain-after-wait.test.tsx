import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadFormulaEditor } from "../components/editors/use-formula-editor-preload";
import DataTable from "../DataTable";
import loadFormulaRuntime, {
  getFormulaRuntime,
} from "../features/formulas/utils/load-formula-runtime";
import { type DataTableColumn } from "../types/column";

interface Item {
  id: number;
  price: number;
  total: string;
}

const ITEMS: ReadonlyArray<Item> = [{ id: 1, price: 5, total: "=price*2" }];

const PLAIN_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  ...PLAIN_COLUMNS,
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const grid = (name: string) => screen.getByRole("grid", { name });

/** The texts of the cells of each row. The first row of the grid is the title row. */
const bodyTexts = (name: string) =>
  within(grid(name))
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("gridcell")
        .map((cell) => cell.textContent),
    );

describe("DataTable without formulas after another table has waited for the formula code", () => {
  it("shows its rows right after the first render and logs no error", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    // Without the engine, the first table must wait.
    expect(getFormulaRuntime()).toBeNull();
    await act(async () => {
      render(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);
    });
    await act(async () => {
      await loadFormulaRuntime();
      await loadFormulaEditor();
    });
    expect(await screen.findByRole("gridcell", { name: "10" })).toBeDefined();
    expect(bodyTexts("Items")).toEqual([["5", "10"]]);

    // The render is not awaited, so a table that suspends would still be the waiting one below.
    render(<DataTable label="Plain" rows={ITEMS} columns={PLAIN_COLUMNS} />);

    expect(grid("Plain").getAttribute("aria-busy")).toBeNull();
    expect(grid("Plain").closest("[inert]")).toBeNull();
    expect(bodyTexts("Plain")).toEqual([["5"]]);
    expect(consoleError.mock.calls).toEqual([]);
  });
});
