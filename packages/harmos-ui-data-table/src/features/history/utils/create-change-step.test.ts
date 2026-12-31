import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

const stops: Array<() => void> = [];

beforeEach(() => {
  // A step that fails also goes to the console.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.restoreAllMocks();
});

const ROWS = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
];

function setup(props: Partial<DataTableProps> = {}) {
  const controller = createTable({
    label: "People",
    rows: ROWS,
    columns: [{ field: "name", editable: true }],
    ...props,
  });
  stops.push(controller.start());
  return controller.table.api;
}

const shown = (api: DataTableApi) =>
  api.getAllRowIds().map((id) => [id, api.getCellValue(id, "name")]);

const remove = (id: RowId) => ({ id, _action: "delete" as const });

describe("an edit whose row is gone", () => {
  it("cannot be taken back, and the row stays away", async () => {
    const api = setup();
    await api.saveCellValues(1, { name: "Ann" });

    api.updateRows([remove(1)]);

    expect(api.history.canUndo()).toBe(false);
    await expect(api.history.undo()).resolves.toBe(false);
    expect(shown(api)).toEqual([[2, "Ben"]]);
  });

  it("cannot be done again after its undo", async () => {
    const api = setup();
    await api.saveCellValues(1, { name: "Ann" });
    await api.history.undo();
    expect(api.history.canRedo()).toBe(true);

    api.updateRows([remove(1)]);

    expect(api.history.canRedo()).toBe(false);
    await expect(api.history.redo()).resolves.toBe(false);
    expect(shown(api)).toEqual([[2, "Ben"]]);
  });

  it("does not stop the undo of a newer edit of another row", async () => {
    const api = setup();
    await api.saveCellValues(1, { name: "Ann" });
    await api.saveCellValues(2, { name: "Bob" });

    api.updateRows([remove(1)]);

    await expect(api.history.undo()).resolves.toBe(true);
    expect(shown(api)).toEqual([[2, "Ben"]]);
    await expect(api.history.undo()).resolves.toBe(false);
  });
});

describe("a paste that added a row", () => {
  /** Pastes two lines from the last row on, so the second line becomes row 5. */
  async function pasteOverTheEnd() {
    let refusedId: RowId | null = null;
    const api = setup({
      rows: [{ id: 1, name: "Ana" }],
      clipboardPasteOptions: { createRows: () => [{ id: 5, name: "" }] },
      processRowUpdate(row, _oldRow, { rowId }) {
        if (rowId === refusedId) throw new Error("offline");
        return row;
      },
      onProcessRowUpdateError: () => {},
    });
    api.setCellFocus(1, "name");
    await api.pasteText("x\ny");
    expect(shown(api)).toEqual(PASTED);
    return {
      api,
      refuse(id: RowId | null) {
        refusedId = id;
      },
    };
  }

  const BEFORE = [[1, "Ana"]];
  const PASTED = [
    [1, "x"],
    [5, "y"],
  ];

  it("takes the new row out with an undo and adds it again with a redo", async () => {
    const { api } = await pasteOverTheEnd();

    await expect(api.history.undo()).resolves.toBe(true);
    expect(shown(api)).toEqual(BEFORE);

    await expect(api.history.redo()).resolves.toBe(true);
    expect(shown(api)).toEqual(PASTED);

    await expect(api.history.undo()).resolves.toBe(true);
    expect(shown(api)).toEqual(BEFORE);
  });

  it("keeps the new row until an undo succeeds", async () => {
    const { api, refuse } = await pasteOverTheEnd();

    refuse(1);
    await expect(api.history.undo()).resolves.toBe(false);
    expect(shown(api)).toEqual(PASTED);

    refuse(null);
    await expect(api.history.undo()).resolves.toBe(true);
    expect(shown(api)).toEqual(BEFORE);
  });

  it("adds the new row once if the first redo fails", async () => {
    const { api, refuse } = await pasteOverTheEnd();
    await api.history.undo();

    refuse(1);
    await expect(api.history.redo()).resolves.toBe(false);
    refuse(null);
    await expect(api.history.redo()).resolves.toBe(true);

    expect(shown(api)).toEqual(PASTED);
  });

  it("cannot be taken back after the app deleted the new row", async () => {
    const { api } = await pasteOverTheEnd();

    api.updateRows([remove(5)]);

    expect(api.history.canUndo()).toBe(false);
    expect(shown(api)).toEqual([[1, "x"]]);
  });

  it("cannot be done again if another row has the id now", async () => {
    const { api } = await pasteOverTheEnd();
    await api.history.undo();

    const other = { id: 5, name: "other" };
    api.updateRows([other]);

    expect(api.history.canRedo()).toBe(false);
    expect(shown(api)).toEqual([
      [1, "Ana"],
      [5, "other"],
    ]);
  });
});
