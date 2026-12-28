import { useState } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataTableColumn } from "../types/column";

// The test holds the import of the engine of the formulas, so it decides when the engine arrives.
// React logs the error of a missing `use` one time for each copy of `react-dom`, so this test stays
// the only one of the file.

const engine = vi.hoisted(() => {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { open, opened };
});

vi.mock(
  "../features/formulas/create-formula-runtime",
  async (importOriginal) => {
    await engine.opened;
    return importOriginal();
  },
);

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

let raiseCount = () => {};

function Counter() {
  const [count, setCount] = useState(0);
  raiseCount = () => setCount((current) => current + 1);
  return <p>Count: {count}</p>;
}

const app = (columns: ReadonlyArray<DataTableColumn<Item>>) => (
  <>
    <Counter />
    <DataTable label="Items" rows={ITEMS} columns={columns} />
  </>
);

afterEach(async () => {
  // Also after a failed assertion, so the import does not stay pending.
  engine.open();
  cleanup();
  await vi.dynamicImportSettled();
  vi.restoreAllMocks();
});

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

describe("DataTable that loses its formulas during the first wait for their code", () => {
  it("shows the rows at once and logs no error", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    // Each render is awaited, because React drops the work of a suspended render in a sync `act`.
    const view = await act(async () => render(app(COLUMNS)));
    expect(grid().getAttribute("aria-busy")).toBe("true");
    expect(grid().closest("[inert]")).not.toBeNull();
    expect(within(grid()).queryAllByRole("gridcell")).toHaveLength(0);

    // React logs the error only if both renders of the table share an ancestor fiber object. Each
    // commit swaps the fibers of the root, so the app commits exactly once between the two renders:
    // zero or two commits hide the error. A click would make React forget the suspended table.
    await act(async () => {
      raiseCount();
    });
    expect(screen.getByText("Count: 1")).toBeDefined();

    // The engine is still held, so the table loses its formulas during its first wait.
    await act(async () => {
      view.rerender(app(PLAIN_COLUMNS));
    });

    expect(grid().closest("[inert]")).toBeNull();
    expect(grid().getAttribute("aria-busy")).toBeNull();
    expect(bodyTexts()).toEqual([["5"]]);
    expect(consoleError.mock.calls).toEqual([]);

    await act(async () => {
      engine.open();
      await vi.dynamicImportSettled();
    });

    expect(bodyTexts()).toEqual([["5"]]);
    expect(consoleError.mock.calls).toEqual([]);
  });
});
