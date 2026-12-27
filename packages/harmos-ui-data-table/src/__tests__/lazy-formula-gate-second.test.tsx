import {
  act,
  cleanup,
  type RenderResult,
  render,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import loadFormulaRuntime from "../features/formulas/utils/load-formula-runtime";
import { type DataTableColumn } from "../types/column";

// The test holds the import of the formula editor, so the engine arrives before it. A static import
// of that module here would wait for the gate too, and the run would never end.

const editorCode = vi.hoisted(() => {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { open, opened };
});

vi.mock("../components/editors/FormulaEditor", async (importOriginal) => {
  await editorCode.opened;
  return importOriginal();
});

interface Item {
  id: number;
  price: number;
  total: string;
}

const FIRST_ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5, total: "=price*2" },
];

const SECOND_ITEMS: ReadonlyArray<Item> = [
  { id: 2, price: 7, total: "=price*2" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

afterEach(async () => {
  // Also after a failed assertion, so the import does not stay pending.
  editorCode.open();
  cleanup();
  await vi.dynamicImportSettled();
});

describe("A second DataTable with formulas while the formula editor still loads", () => {
  it("waits, although the engine is here", async () => {
    // Each render is awaited, because React drops the work of a suspended render in a sync `act`.
    const first = await act(async () =>
      render(<DataTable label="First" rows={FIRST_ITEMS} columns={COLUMNS} />),
    );
    const grid = (view: RenderResult) =>
      within(view.container).getByRole("grid");
    expect(grid(first).closest("[inert]")).not.toBeNull();

    // Not `vi.dynamicImportSettled()`, which would also wait for the held import.
    await act(async () => {
      await loadFormulaRuntime();
    });
    const second = await act(async () =>
      render(
        <DataTable label="Second" rows={SECOND_ITEMS} columns={COLUMNS} />,
      ),
    );

    expect(grid(second).closest("[inert]")).not.toBeNull();
    expect(within(grid(second)).queryAllByRole("gridcell")).toHaveLength(0);
    expect(within(second.container).queryByText("=price*2")).toBeNull();

    await act(async () => {
      editorCode.open();
      await vi.dynamicImportSettled();
    });

    expect(
      await within(first.container).findByRole("gridcell", { name: "10" }),
    ).toBeDefined();
    expect(
      await within(second.container).findByRole("gridcell", { name: "14" }),
    ).toBeDefined();
    expect(grid(first).closest("[inert]")).toBeNull();
    expect(grid(second).closest("[inert]")).toBeNull();
  });
});
