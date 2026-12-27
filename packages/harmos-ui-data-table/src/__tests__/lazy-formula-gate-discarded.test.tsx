import { startTransition, useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataTableColumn } from "../types/column";

// The test meets the code of the formulas cold, so this file loads nothing before it.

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

/** An app that brings the formula column in a transition, and changes the density at once. */
function App() {
  const [columns, setColumns] = useState(PLAIN_COLUMNS);
  const [isCompact, setCompact] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => startTransition(() => setColumns(COLUMNS))}
      >
        Add total
      </button>
      <button type="button" onClick={() => setCompact(true)}>
        Compact
      </button>
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={columns}
        density={isCompact ? "compact" : "standard"}
      />
    </>
  );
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

describe("DataTable after a render with a formula that React did not commit", () => {
  it("keeps the table of the props without formulas in view", async () => {
    render(<App />);

    // No click is awaited, so the dynamic import cannot settle between the two renders.
    fireEvent.click(screen.getByRole("button", { name: "Add total" }));
    fireEvent.click(screen.getByRole("button", { name: "Compact" }));

    expect(grid().closest("[inert]")).toBeNull();
    expect(grid().getAttribute("aria-busy")).toBeNull();
    expect(bodyTexts()).toEqual([["5"], ["7"]]);

    await act(async () => {
      await vi.dynamicImportSettled();
    });

    expect(await screen.findByRole("gridcell", { name: "14" })).toBeDefined();
    expect(bodyTexts()).toEqual([
      ["5", "10"],
      ["7", "14"],
    ]);
  });
});
