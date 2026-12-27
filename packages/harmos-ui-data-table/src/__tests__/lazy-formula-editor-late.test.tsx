import { createRef } from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import loadFormulaRuntime from "../features/formulas/utils/load-formula-runtime";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test holds the import of the formula editor, so the engine is here before it. A static import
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
  total: number | string;
  note: string;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5, total: 0, note: "a" },
  { id: 2, price: 7, total: "=price*2", note: "b" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    allowFormulas: true,
    editable: true,
  },
  { field: "note", headerName: "Note", type: "string", editable: true },
];

afterEach(async () => {
  // Also after a failed assertion, so the import does not stay pending.
  editorCode.open();
  cleanup();
  await vi.dynamicImportSettled();
});

/** Renders a table with rows after the engine has loaded, and before the editor if it is held. */
async function renderItems() {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  // Not `vi.dynamicImportSettled()`, which would also wait for the held import.
  await act(async () => {
    await loadFormulaRuntime();
  });
  // Each render is awaited, because React drops the work of a suspended render in a sync `act`.
  await act(async () => {
    render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        formulaReferencePicking
      />,
    );
  });

  function cell(id: number, field: string) {
    const element = apiRef.current?.getCellElement(id, field) ?? null;
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  return { user, cell };
}

describe("A DataTable with formulas whose engine is here before the formula editor", () => {
  it("waits for the formula editor although the engine is here", async () => {
    await renderItems();

    const grid = screen.getByRole("grid", { name: "Items" });
    expect(grid.closest("[inert]")).not.toBeNull();
    expect(within(grid).queryAllByRole("gridcell")).toHaveLength(0);
    expect(screen.queryByText("=price*2")).toBeNull();
  });

  it("gives the first edit the formula editor after the wait", async () => {
    const { user, cell } = await renderItems();
    await act(async () => {
      editorCode.open();
      await vi.dynamicImportSettled();
    });
    await screen.findByRole("gridcell", { name: "7" });

    await user.click(cell(1, "total"));
    await user.keyboard("=");
    await waitFor(() =>
      expect(cell(1, "total").contains(document.activeElement)).toBe(true),
    );

    expect(document.activeElement).toBeInstanceOf(HTMLTextAreaElement);
  });
});
