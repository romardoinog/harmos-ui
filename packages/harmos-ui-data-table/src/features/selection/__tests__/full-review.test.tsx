import { createRef, useState } from "react";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type EditCellProps } from "../../editing/types";
import { type RowSelectionModel } from "../types";

const stops: Array<() => void> = [];

afterEach(() => {
  cleanup();
  for (const stop of stops.splice(0)) stop();
});

function setup(props: Partial<DataTableProps>) {
  const controller = createTable({
    label: "Products",
    rows: [],
    columns: [{ field: "name", editable: true }],
    ...props,
  });
  stops.push(controller.start());
  return controller.table.api;
}

const rowsOf = (api: DataTableApi) => [...api.getRowModels().values()];

describe("a copy of one cell", () => {
  it.each([
    ["with a line break", "first line\nsecond line"],
    ["that starts with a quote", '"quoted"'],
    ["in quotes with a line break", '"first"\nsecond'],
  ])("pastes a text %s into one cell only", async (_name, text) => {
    const onClipboardCopy = vi.fn<(copied: string) => void>();
    const api = setup({
      rows: [
        { id: 1, note: text },
        { id: 2, note: "old" },
        { id: 3, note: "stays" },
      ],
      columns: [{ field: "note", type: "longText", editable: true }],
      onClipboardCopy,
    });
    api.setCellFocus(1, "note");
    await api.copySelection();
    api.setCellFocus(2, "note");

    await api.pasteText(onClipboardCopy.mock.lastCall?.[0] ?? "");

    expect(rowsOf(api)).toEqual([
      { id: 1, note: text },
      { id: 2, note: text },
      { id: 3, note: "stays" },
    ]);
  });
});

describe("a range of rows that the app controls", () => {
  const PEOPLE = [1, 2, 3, 4, 5, 6].map((id) => ({ id, name: `name ${id}` }));

  it("shrinks if a second Shift+click is nearer to its start", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<{ id: number; name: string }>>();
    function ControlledTable() {
      const [model, setModel] = useState<RowSelectionModel>({
        type: "include",
        ids: new Set(),
      });
      return (
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={[{ field: "name" }]}
          apiRef={apiRef}
          checkboxSelection
          rowSelectionModel={model}
          onRowSelectionModelChange={setModel}
        />
      );
    }
    render(<ControlledTable />);
    const cell = (id: number) => {
      const element = apiRef.current?.getCellElement(id, "name") ?? null;
      if (element == null) throw new Error(`There is no cell of row ${id}.`);
      return element;
    };
    const selectedIds = () =>
      PEOPLE.map(({ id }) => id).filter((id) =>
        apiRef.current?.isRowSelected(id),
      );

    await user.click(cell(1));
    await user.keyboard("{Shift>}");
    await user.click(cell(5));
    expect(selectedIds()).toEqual([1, 2, 3, 4, 5]);
    await user.click(cell(3));
    await user.keyboard("{/Shift}");

    expect(selectedIds()).toEqual([1, 2, 3]);
  });
});

type Check = NonNullable<DataTableColumn["preProcessEditCellProps"]>;

const isNegative = ({ value }: EditCellProps) =>
  typeof value === "number" && value < 0;

describe("a paste of a value that the check of its column refuses", () => {
  const CHECKS: ReadonlyArray<[string, Check]> = [
    [
      "returns an error",
      ({ props }) => ({ ...props, error: isNegative(props) }),
    ],
    [
      "throws",
      ({ props }) => {
        if (isNegative(props)) throw new Error("The number is negative.");
        return props;
      },
    ],
    [
      "resolves with an error",
      async ({ props }) => ({ ...props, error: isNegative(props) }),
    ],
    [
      "rejects",
      async ({ props }) => {
        if (isNegative(props)) throw new Error("The number is negative.");
        return props;
      },
    ],
  ];

  it.each(CHECKS)(
    "leaves only that cell if the check %s",
    async (_name, preProcessEditCellProps) => {
      const api = setup({
        rows: [
          { id: 1, count: 1, name: "a" },
          { id: 2, count: 2, name: "b" },
        ],
        columns: [
          {
            field: "count",
            type: "number",
            editable: true,
            preProcessEditCellProps,
          },
          { field: "name", editable: true },
        ],
      });
      api.setCellFocus(1, "count");

      await api.pasteText("-5\tx\n7\ty");

      expect(rowsOf(api)).toEqual([
        { id: 1, count: 1, name: "x" },
        { id: 2, count: 7, name: "y" },
      ]);
    },
  );
});

describe("selected cells that a person does not see", () => {
  const ROWS = ["a", "b", "c", "d"].map((name, index) => ({
    id: index + 1,
    name,
  }));

  it("do not change by a paste on another page", async () => {
    const api = setup({
      rows: ROWS,
      cellSelection: true,
      pageSizeOptions: [2],
      initialState: { pagination: { paginationModel: { pageSize: 2 } } },
    });
    api.selectCellRange({ id: 1, field: "name" }, { id: 2, field: "name" });
    api.setPage(1);
    expect(api.getPaginationModel().page).toBe(1);

    await api.pasteText("x");

    expect(api.getRow(1)).toEqual(ROWS[0]);
    expect(api.getRow(2)).toEqual(ROWS[1]);
  });

  it("leave the selection together with their deleted row", () => {
    const api = setup({ rows: ROWS, cellSelection: true });
    api.selectCellRange({ id: 1, field: "name" }, { id: 3, field: "name" });

    const deletes = [1, 3].map((id) => ({ id, _action: "delete" as const }));
    api.updateRows(deletes);

    expect(api.getSelectedCellsAsArray()).toEqual([{ id: 2, field: "name" }]);
  });
});

describe("rows that are deselected one by one after select all", () => {
  it("leave no selection for a row that comes later", () => {
    const api = setup({
      rows: [
        { id: 1, name: "a" },
        { id: 2, name: "b" },
      ],
    });
    api.setRowSelectionModel({ type: "exclude", ids: new Set() });
    expect(api.getSelectedRows().size).toBe(2);
    api.selectRow(1, false);
    api.selectRow(2, false);

    const added = { id: 3, name: "c" };
    api.updateRows([added]);

    expect(api.getRow(3)).toEqual(added);
    expect(api.getSelectedRows().size).toBe(0);
  });
});

describe("a paste into a date cell", () => {
  const OLD_DATE = new Date(2020, 4, 6);

  async function pasteDate(text: string) {
    const api = setup({
      rows: [{ id: 1, due: OLD_DATE }],
      columns: [{ field: "due", type: "date", editable: true }],
    });
    api.setCellFocus(1, "due");
    await api.pasteText(text);
    const value: unknown = api.getCellValue(1, "due");
    if (!(value instanceof Date)) throw new Error("The cell holds no date.");
    return value;
  }

  it("keeps a year below 100 as written", async () => {
    const date = await pasteDate("0026-01-05");

    expect(date.getFullYear()).toBe(26);
  });

  it("changes nothing for a day that does not exist", async () => {
    await expect(pasteDate("2026-02-31")).resolves.toEqual(OLD_DATE);
  });
});

describe("a paste that adds a row", () => {
  /** Pastes two lines from the only row on, so the second line needs a new row. */
  async function pasteTwoLines(
    createdRow: object,
    processRowUpdate: NonNullable<DataTableProps["processRowUpdate"]>,
  ) {
    const onClipboardPasteEnd =
      vi.fn<NonNullable<DataTableProps["onClipboardPasteEnd"]>>();
    const api = setup({
      rows: [{ id: 1, name: "a", count: 1 }],
      columns: [
        { field: "name", editable: true },
        { field: "count", type: "number", editable: true },
      ],
      clipboardPasteOptions: { createRows: () => [createdRow] },
      onClipboardPasteEnd,
      processRowUpdate,
    });
    api.setCellFocus(1, "name");
    await api.pasteText("x\t5\ny\t6");
    return { api, end: onClipboardPasteEnd.mock.lastCall?.[0] };
  }

  it("keeps the pasted values if the app answers with only the id of the server", async () => {
    const { api } = await pasteTwoLines(
      { id: 5, name: "", count: 0 },
      async (row, _oldRow, { rowId }) => (rowId === 1 ? row : { id: 900 }),
    );

    expect(api.getAllRowIds()).toEqual([1, 900]);
    expect(api.getRow(900)).toEqual({ id: 900, name: "y", count: 6 });
  });

  it("adds no row if the app answers with a delete", async () => {
    const { api, end } = await pasteTwoLines(
      { id: 5, name: "", count: 0 },
      async (row, _oldRow, { rowId }) =>
        rowId === 1 ? row : { id: rowId, _action: "delete" },
    );

    expect(api.getAllRowIds()).toEqual([1]);
    expect(end?.createdRows.size).toBe(0);
  });

  it("leaves the pasted values out if the app answers with the old row", async () => {
    const { api } = await pasteTwoLines({ id: 5 }, async (_row, old) => old);

    expect(api.getRow(5)).toEqual({ id: 5 });
  });
});

/** A check whose calls end one by one, when the test says so. */
function createPendingCheck() {
  const ends: Array<() => void> = [];
  const check = vi.fn<Check>(
    ({ props }) =>
      new Promise((resolve) => {
        ends.push(() => resolve(props));
      }),
  );
  function end(index: number) {
    const endCheck = ends[index];
    if (endCheck === undefined) throw new Error(`There is no check ${index}.`);
    endCheck();
  }
  return { check, end };
}

/** A table with one row, the focus on `name`, and a check only on `sku`. */
function setupChecked(check: Check, props: Partial<DataTableProps> = {}) {
  const api = setup({
    rows: [{ id: 1, name: "a", sku: "b" }],
    columns: [
      { field: "name", editable: true },
      { field: "sku", editable: true, preProcessEditCellProps: check },
    ],
    ...props,
  });
  api.setCellFocus(1, "name");
  return api;
}

describe("a paste that waits for the check of a column", () => {
  it("does not write over an edit that is saved before the check ends", async () => {
    const { check, end } = createPendingCheck();
    const api = setupChecked(check);
    const pasting = api.pasteText("X\tS1");
    await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(1));

    const saving = api.saveCellValues(1, { name: "Y" });
    end(0);
    await Promise.all([pasting, saving]);

    expect(api.getRow(1)).toEqual({ id: 1, name: "Y", sku: "S1" });
  });

  it("does not write over an edit whose save still runs after the check", async () => {
    const { check, end } = createPendingCheck();
    let answer: () => void = () => {};
    const onSaveOfEdit = vi.fn();
    const api = setupChecked(check, {
      processRowUpdate(row) {
        if (Reflect.get(row, "name") !== "Y") return row;
        onSaveOfEdit();
        return new Promise<object>((resolve) => {
          answer = () => resolve(row);
        });
      },
    });
    const pasting = api.pasteText("X\tS1");
    await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(1));

    const saving = api.saveCellValues(1, { name: "Y" });
    end(0);
    await vi.waitFor(() => expect(onSaveOfEdit).toHaveBeenCalled());
    answer();
    await Promise.all([pasting, saving]);

    expect(api.getRow(1)).toEqual({ id: 1, name: "Y", sku: "S1" });
  });

  it.each([
    { order: "first", first: 1, second: 0 },
    { order: "last", first: 0, second: 1 },
  ])(
    "loses to a later paste whose check ends $order",
    async ({ first, second }) => {
      const { check, end } = createPendingCheck();
      const api = setupChecked(check);
      const earlier = api.pasteText("X1\tS1");
      await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(1));
      const later = api.pasteText("X2\tS2");
      await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(2));

      end(first);
      end(second);
      await Promise.all([earlier, later]);

      expect(api.getRow(1)).toEqual({ id: 1, name: "X2", sku: "S2" });
    },
  );

  it("does not hold a row back whose own check has ended", async () => {
    const check = vi.fn<Check>(({ id, props }) =>
      id === 1 ? new Promise(() => {}) : Promise.resolve(props),
    );
    const api = setupChecked(check, {
      rows: [
        { id: 1, name: "a", sku: "b" },
        { id: 2, name: "c", sku: "d" },
      ],
    });
    api.setCellFocus(1, "sku");
    // It never ends, because the check of row 1 never does.
    void api.pasteText("S1\nS2");
    await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(2));

    await api.saveCellValues(2, { name: "Y" });

    expect(api.getRow(2)).toEqual({ id: 2, name: "Y", sku: "S2" });
  });
});
