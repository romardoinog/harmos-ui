import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ActionsCell from "../components/cells/ActionsCell";
import ActionsCellItem from "../components/cells/ActionsCellItem";
import DataTable from "../DataTable";
import { type DataSource } from "../features/data-source/types";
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

const COLUMNS_WITH_ACTIONS: ReadonlyArray<DataTableColumn<Item>> = [
  ...COLUMNS,
  {
    field: "actions",
    type: "actions",
    renderCell: (params) => (
      <ActionsCell {...params}>
        <ActionsCellItem label="Open" />
      </ActionsCell>
    ),
  },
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
  await screen.findByRole("gridcell", { name: "a" });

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

/** Opens the total cell of the first row with `=` and types `1+` after it. */
async function typeFormula({ user, cell }: Items) {
  await user.click(cell(1, "total"));
  await user.keyboard("=");
  await waitFor(() =>
    expect(document.activeElement).toBeInstanceOf(HTMLInputElement),
  );
  await user.keyboard("1+");
  const field = focusedInput();
  expect(field.value).toBe("=1+");
  return field;
}

function noteInput({ cell }: Items, id: number) {
  const input = cell(id, "note").querySelector("input");
  if (input == null) throw new Error(`Row ${id} has no field for the note.`);
  return input;
}

/** Runs the timers that a press has set, so a late save cannot pass unseen. */
async function runPendingTimers() {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

describe("The edges of a held formula, after the formula editor failed to load", () => {
  it("saves the formula on a click outside of the cells", async () => {
    const table = await renderItems();
    await typeFormula(table);
    const header = table.api().getColumnHeaderElement("price");
    if (header == null) throw new Error("There is no title of price.");

    await table.user.click(header);
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: "=1+",
    });
  });

  it("saves the row on a click when another field of it has the focus", async () => {
    const table = await renderItems({ editMode: "row" });
    await typeFormula(table);

    await table.user.click(noteInput(table, 1));
    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: "=1+",
    });
  });

  it("lets a press on another field of the edited row move the focus", async () => {
    const table = await renderItems({ editMode: "row" });
    await typeFormula(table);
    const note = noteInput(table, 1);

    await table.user.click(note);
    await runPendingTimers();

    expect(document.activeElement).toBe(note);
    expect(table.processRowUpdate).not.toHaveBeenCalled();
  });

  it("does not hold a click in a table with a `dataSource`", async () => {
    const getRows = vi
      .fn<DataSource<Item>["getRows"]>()
      .mockResolvedValue({ rows: [...ITEMS], rowCount: ITEMS.length });
    const updateRow = vi
      .fn<NonNullable<DataSource<Item>["updateRow"]>>()
      .mockImplementation(({ updatedRow }) => Promise.resolve(updatedRow));
    const table = await renderItems({
      rows: undefined,
      dataSource: { getRows, updateRow },
    });
    await typeFormula(table);

    await table.user.click(table.cell(2, "price"));
    await runPendingTimers();

    await waitFor(() =>
      expect(table.api().getCellMode(1, "total")).toBe("view"),
    );
    expect(table.cell(1, "total").querySelector("input")).toBeNull();
  });

  it("works on a double click again after Escape ended a held edit", async () => {
    const table = await renderItems();
    await typeFormula(table);
    await table.user.click(table.cell(2, "price"));

    await table.user.keyboard("{Escape}");
    await waitFor(() =>
      expect(table.api().getCellMode(1, "total")).toBe("view"),
    );
    await table.user.click(table.cell(2, "price"));
    await table.user.dblClick(table.cell(2, "note"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(table.api().getCellMode(2, "note")).toBe("edit");
    expect(document.activeElement).toBe(noteInput(table, 2));
  });

  it("keeps the text through a right press and two held clicks", async () => {
    const table = await renderItems();
    const field = await typeFormula(table);

    await table.user.pointer({
      keys: "[MouseRight]",
      target: table.cell(2, "price"),
    });
    await table.user.click(table.cell(2, "price"));
    await table.user.click(table.cell(2, "note"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("=1+");
  });

  it("ends an edit of a formula that is back to its stored text", async () => {
    const table = await renderItems();
    await table.user.click(table.cell(2, "total"));
    await table.user.keyboard("{Enter}");
    await waitFor(() => expect(focusedInput().value).toBe("=price*2"));
    await table.user.keyboard("1");
    expect(focusedInput().value).toBe("=price*21");
    await table.user.keyboard("{Backspace}");
    expect(focusedInput().value).toBe("=price*2");

    await table.user.click(table.cell(1, "price"));
    await runPendingTimers();

    expect(table.api().getCellMode(2, "total")).toBe("view");
    expect(table.processRowUpdate).not.toHaveBeenCalled();
  });

  it("saves the formula on a press on a button of another row", async () => {
    const table = await renderItems({ columns: COLUMNS_WITH_ACTIONS });
    await typeFormula(table);
    const button = table.cell(2, "actions").querySelector("button");
    if (button == null) throw new Error("Row 2 has no action button.");

    await table.user.click(button);
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 1,
      total: "=1+",
    });
  });
});
