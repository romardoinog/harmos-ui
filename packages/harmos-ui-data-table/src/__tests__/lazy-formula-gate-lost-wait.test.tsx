import { lazy, Suspense, use, useState } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadFormulaEditor } from "../components/editors/use-formula-editor-preload";
import DataTable from "../DataTable";
import loadFormulaRuntime from "../features/formulas/utils/load-formula-runtime";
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

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

function createGate() {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { open, opened };
}

const parentGate = createGate();
const siblingGate = createGate();

// Not `use`: React remembers only the last component that suspended with it, which must be the table.
const Sibling = lazy(async () => {
  await siblingGate.opened;
  return { default: () => <p>Sibling</p> };
});

/** A part of the app that suspends first, so the table mounts after the fallback is in view. */
function Example() {
  use(parentGate.opened);
  return (
    <>
      <DataTable label="Items" rows={ITEMS} columns={COLUMNS} />
      <Sibling />
    </>
  );
}

let raiseCount = () => {};

function Counter() {
  const [count, setCount] = useState(0);
  raiseCount = () => setCount((current) => current + 1);
  return <p>Count: {count}</p>;
}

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

describe("DataTable whose wait for the formula code React throws away", () => {
  it("logs no error when the code is here before the table renders again", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await act(async () => {
      render(
        <>
          <Counter />
          <Suspense fallback={<p>Loading</p>}>
            <Example />
          </Suspense>
        </>,
      );
    });
    expect(screen.getByText("Loading")).toBeDefined();

    // The table now waits for the engine, and the sibling makes React throw the waiting table away.
    await act(async () => {
      parentGate.open();
      await parentGate.opened;
    });
    expect(screen.getByText("Loading")).toBeDefined();

    // React logs the error only if both renders of the table share an ancestor fiber object. Each
    // commit swaps the fibers of the root, so the app commits exactly once between the two renders:
    // zero or two commits hide the error. A click would make React forget the suspended table.
    await act(async () => {
      raiseCount();
    });
    expect(screen.getByText("Count: 1")).toBeDefined();

    await act(async () => {
      engine.open();
      await loadFormulaRuntime();
      await loadFormulaEditor();
    });
    await act(async () => {
      siblingGate.open();
      await siblingGate.opened;
    });

    expect(await screen.findByRole("gridcell", { name: "10" })).toBeDefined();
    expect(bodyTexts()).toEqual([["5", "10"]]);
    expect(grid().getAttribute("aria-busy")).toBeNull();
    expect(grid().closest("[inert]")).toBeNull();
    expect(consoleError.mock.calls).toEqual([]);
  });
});
