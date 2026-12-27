import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import loadFormulaRuntime from "../features/formulas/utils/load-formula-runtime";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";
import { type DataTableProps } from "../types/props";

// The test holds the import of the formula editor, so the code arrives in the middle of an edit. A
// static import of that module here would wait for the gate too, and the run would never end.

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

/** Renders a table that has the engine at its start, so it does not wait for the held import. */
async function renderItems(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  const processRowUpdate = vi.fn((newRow: Item) => newRow);
  await act(async () => {
    await loadFormulaRuntime();
  });
  await act(async () => {
    render(
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        processRowUpdate={processRowUpdate}
        formulaReferencePicking
        {...props}
      />,
    );
  });
  const grid = screen.getByRole("grid", { name: "Items" });
  expect(grid.closest("[inert]")).toBeNull();

  function api() {
    const { current } = apiRef;
    if (current == null) throw new Error("The table gave no api.");
    return current;
  }

  function cell(id: number, field: string) {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  return { user, api, cell, processRowUpdate };
}

/** Opens the total cell of the first row with `=` and types the rest of a formula. */
async function typeFormula(
  { user, cell }: Awaited<ReturnType<typeof renderItems>>,
  rest: string,
) {
  await user.click(cell(1, "total"));
  await user.keyboard("=");
  await waitFor(() =>
    expect(cell(1, "total").contains(document.activeElement)).toBe(true),
  );
  await user.keyboard(rest);
}

async function deliverEditorCode() {
  await act(async () => {
    editorCode.open();
    await vi.dynamicImportSettled();
  });
}

/** Runs the timers that a press has set, so a late save cannot pass unseen. */
async function runPendingTimers() {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

// The first test needs the code to be missing, so it stays the first one of this file.
describe("An edit of a formula while the code of the formula editor arrives", () => {
  it("keeps the plain field and the edit when the code arrives before the click", async () => {
    const table = await renderItems();
    await typeFormula(table, "1+");
    const field = document.activeElement;
    if (!(field instanceof HTMLInputElement)) {
      throw new Error("The focus is not in a plain text field.");
    }
    expect(field.value).toBe("=1+");

    await deliverEditorCode();
    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("=1+");
  });

  it("gives the next cell the formula editor", async () => {
    // Without the list of suggestions, Escape goes to the edit.
    const table = await renderItems({ disableFormulaAutocomplete: true });
    await typeFormula(table, "1+");
    await deliverEditorCode();
    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();
    await table.user.keyboard("{Escape}");
    await waitFor(() =>
      expect(table.api().getCellMode(1, "total")).toBe("view"),
    );

    await typeFormula(table, "1");

    expect(document.activeElement).toBeInstanceOf(HTMLTextAreaElement);
  });
});
