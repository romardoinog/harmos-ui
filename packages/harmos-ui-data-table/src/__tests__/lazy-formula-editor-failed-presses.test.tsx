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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { ROWS_LABELS } from "../labels/rows";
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
  const processRowUpdate = vi.fn(
    (newRow: Item): Item | Promise<Item> => newRow,
  );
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
  // The price of the second row shows the same text in every variant of this file.
  await screen.findByRole("gridcell", { name: "7" });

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

/** Opens the total cell of the first row with `=` and types the rest of a formula. */
async function typeFormula({ user, cell }: Items, rest: string) {
  await user.click(cell(1, "total"));
  await user.keyboard("=");
  await waitFor(() =>
    expect(document.activeElement).toBeInstanceOf(HTMLInputElement),
  );
  await user.keyboard(rest);
  const field = focusedInput();
  expect(field.value).toBe(`=${rest}`);
  return field;
}

/** Opens the stored formula of the second row with Enter and types nothing. */
async function openStoredFormula({ user, cell }: Items, stored: string) {
  await user.click(cell(2, "total"));
  await user.keyboard("{Enter}");
  await waitFor(() => expect(focusedInput().value).toBe(stored));
  return focusedInput();
}

/** Runs the timers that a press has set, so a late save cannot pass unseen. */
async function runPendingTimers() {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

function expectOneSave({ processRowUpdate }: Items) {
  expect(processRowUpdate).toHaveBeenCalledTimes(1);
  expect(processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
    id: 1,
    total: "=1+2",
  });
}

describe("A press on a cell while the plain field holds a formula", () => {
  it("lets a click move on while the save runs", async () => {
    const table = await renderItems();
    let finishSave = () => {};
    table.processRowUpdate.mockImplementation(
      (newRow) =>
        new Promise<Item>((resolve) => {
          finishSave = () => resolve(newRow);
        }),
    );
    const field = await typeFormula(table, "1+2");
    await table.user.keyboard("{Enter}");
    await runPendingTimers();
    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(field);

    await table.user.click(table.cell(2, "note"));
    await runPendingTimers();

    expect(document.activeElement).not.toBe(field);
    expect(table.cell(2, "note").contains(document.activeElement)).toBe(true);

    await act(async () => {
      finishSave();
    });
  });

  it("saves the formula on a click in the checkbox column", async () => {
    const table = await renderItems({ checkboxSelection: true });
    await typeFormula(table, "1+2");
    const row = table.api().getRowElement(2);
    if (row == null) throw new Error("There is no row 2.");
    const box = within(row)
      .getByRole("checkbox")
      .closest<HTMLElement>('[role="gridcell"]');
    if (box == null) throw new Error("The check box of row 2 has no cell.");

    await table.user.click(box);
    await runPendingTimers();

    expectOneSave(table);
  });

  it("saves the formula on a click on a pinned row", async () => {
    const table = await renderItems({
      pinnedRows: { bottom: [{ id: 9, price: 1, total: 0, note: "p" }] },
    });
    await typeFormula(table, "1+2");

    await table.user.click(table.cell(9, "price"));
    await runPendingTimers();

    expectOneSave(table);
  });

  it("saves the formula when its group closes", async () => {
    const table = await renderItems({
      rows: [
        { id: 1, price: 5, total: 0, note: "a" },
        { id: 2, price: 7, total: "=price*2", note: "a" },
      ],
      rowGroupingModel: ["note"],
      defaultGroupingExpansionDepth: -1,
    });
    await typeFormula(table, "1+2");

    await table.user.click(
      screen.getByRole("button", { name: ROWS_LABELS.collapseGroup }),
    );
    await runPendingTimers();

    expectOneSave(table);
  });

  it("ends an edit of an untouched formula in A1 notation", async () => {
    const table = await renderItems({
      formulaA1Notation: true,
      rows: [
        { id: 1, price: 5, total: 0, note: "a" },
        { id: 2, price: 7, total: "=A1*2", note: "b" },
      ],
    });
    await openStoredFormula(table, "=A1*2");

    await table.user.click(table.cell(1, "price"));
    await runPendingTimers();

    expect(table.api().getCellMode(2, "total")).toBe("view");
    expect(table.processRowUpdate).not.toHaveBeenCalled();
  });

  it("ends an edit of an untouched formula after the row changed", async () => {
    const table = await renderItems();
    const field = await openStoredFormula(table, "=price*2");
    act(() => {
      table.api().updateRows([{ id: 2, total: "=price*3" }]);
    });
    expect(table.api().getRow(2)).toMatchObject({ total: "=price*3" });
    expect(document.activeElement).toBe(field);

    await table.user.click(table.cell(1, "price"));
    await runPendingTimers();

    expect(table.api().getCellMode(2, "total")).toBe("view");
    expect(table.processRowUpdate).not.toHaveBeenCalled();
  });

  it("saves a row whose formula is untouched", async () => {
    const table = await renderItems({ editMode: "row" });
    const field = await openStoredFormula(table, "=price*2");
    await act(async () => {
      await table.api().setEditCellValue({ id: 2, field: "note", value: "c" });
    });
    expect(document.activeElement).toBe(field);

    await table.user.click(table.cell(1, "price"));
    await runPendingTimers();

    expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
    expect(table.processRowUpdate.mock.calls[0]?.[0]).toMatchObject({
      id: 2,
      note: "c",
      total: "=price*2",
    });
  });

  it("still holds a click on a cell that a formula can read", async () => {
    const table = await renderItems();
    const field = await typeFormula(table, "1+");

    await table.user.click(table.cell(2, "note"));
    await runPendingTimers();

    expect(table.processRowUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
  });
});
