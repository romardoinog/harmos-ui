import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";
import { type DataTableProps } from "../types/props";

// The load of the formula editor fails, so a formula gets the plain field. A static import of that
// module here would fail at the load of this file.

vi.mock("../components/editors/FormulaEditor", () => {
  throw new Error("no editor code");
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

beforeEach(() => {
  // The table logs each failed load of the formula editor.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(async () => {
  cleanup();
  await vi.dynamicImportSettled();
  vi.restoreAllMocks();
});

async function renderItems(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  const processRowUpdate = vi.fn((newRow: Item) => newRow);
  // Each render is awaited, because React drops the work of a suspended render in a sync `act`.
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
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  await screen.findByRole("gridcell", { name: "14" });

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

type Items = Awaited<ReturnType<typeof renderItems>>;

function focusedInput(): HTMLInputElement {
  const element = document.activeElement;
  if (!(element instanceof HTMLInputElement)) {
    throw new Error("The focus is not in a plain text field.");
  }
  return element;
}

/** Opens the total cell of the first row with the first character and types the rest. */
async function typeTotal({ user, cell }: Items, first: string, rest: string) {
  await user.click(cell(1, "total"));
  await user.keyboard(first);
  await waitFor(() =>
    expect(document.activeElement).toBeInstanceOf(HTMLInputElement),
  );
  await user.keyboard(rest);
  const field = focusedInput();
  expect(field.value).toBe(first + rest);
  return field;
}

/** Runs the timers that a press has set, so a late save cannot pass unseen. */
async function runPendingTimers() {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

describe("A formula in the plain field, after the formula editor failed to load", () => {
  it("keeps the edit open when a click cannot write a reference", async () => {
    const table = await renderItems();
    const field = await typeTotal(table, "=", "1+");
    expect(console.error).toHaveBeenCalled();

    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("=1+");
  });

  it("saves the finished formula with Enter after a held click", async () => {
    const table = await renderItems();
    await typeTotal(table, "=", "1+");

    await table.user.click(table.cell(2, "price"));
    await table.user.keyboard("price{Enter}");
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: "=1+price",
    });
  });

  it("holds a click also for a formula that reads", async () => {
    const table = await renderItems();
    const field = await typeTotal(table, "=", "1+2");

    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);

    await table.user.keyboard("{Enter}");
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: "=1+2",
    });
  });

  it("opens no second editor on a double click", async () => {
    const table = await renderItems();
    const field = await typeTotal(table, "=", "1+");
    const grid = screen.getByRole("grid", { name: "Items" });
    expect(grid.querySelectorAll("input, textarea")).toHaveLength(1);

    await table.user.dblClick(table.cell(2, "note"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    const fields = grid.querySelectorAll("input, textarea");
    expect(fields).toHaveLength(1);
    expect(fields[0]).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("=1+");
    expect(table.api().getCellMode(2, "note")).toBe("view");
  });

  it("ends an edit of an unchanged formula on a click", async () => {
    const table = await renderItems();
    await table.user.click(table.cell(2, "total"));
    await table.user.keyboard("{Enter}");
    await waitFor(() => expect(focusedInput().value).toBe("=price*2"));

    await table.user.click(table.cell(1, "price"));
    await runPendingTimers();

    expect(table.api().getCellMode(2, "total")).toBe("view");
    expect(table.cell(2, "total").querySelector("input")).toBeNull();
    expect(table.processRowUpdate).not.toHaveBeenCalled();
  });

  it("keeps a row in edit mode", async () => {
    const table = await renderItems({ editMode: "row" });
    const field = await typeTotal(table, "=", "1+");

    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(table.api().getRowMode(1)).toBe("edit");
    expect(table.cell(1, "total").contains(field)).toBe(true);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("=1+");
  });

  it("saves on a click without `formulaReferencePicking`", async () => {
    const table = await renderItems({ formulaReferencePicking: false });
    await typeTotal(table, "=", "1+");

    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: "=1+",
    });
  });

  it("saves a number on a click", async () => {
    const table = await renderItems();
    await typeTotal(table, "1", "2");

    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: 12,
    });
  });
});
