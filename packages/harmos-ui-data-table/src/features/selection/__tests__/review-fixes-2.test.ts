import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

function setup(props: Partial<DataTableProps>) {
  const controller = createTable({
    label: "People",
    rows: [],
    columns: [{ field: "name", editable: true }],
    cellSelection: true,
    ...props,
  });
  controller.start();
  const { table } = controller;
  return { table, api: table.api };
}

const COUNT = 100;

const MANY = Array.from({ length: COUNT }, (_, index) => ({
  id: index + 1,
  name: `r${index + 1}`,
}));

/** A table with many rows, and every name selected for a paste of `P`. */
function setupMany(props: Partial<DataTableProps> = {}) {
  const controller = setup({ rows: MANY, pagination: false, ...props });
  const { table, api } = controller;
  api.selectCellRange({ id: 1, field: "name" }, { id: COUNT, field: "name" });
  const countPasted = () =>
    MANY.filter(({ id }) => api.getCellValue(id, "name") === "P").length;
  /** How many rows showed the pasted text, each time the table told its subscribers. */
  const seen: Array<number> = [];
  const onRows = vi.fn();
  table.store.subscribe(() => seen.push(countPasted()));
  table.events.subscribe("rowsSet", onRows);
  return { ...controller, countPasted, seen, onRows };
}

describe("a paste into many rows", () => {
  it("publishes its rows in one step", async () => {
    const { api, countPasted, seen, onRows } = setupMany();

    await api.pasteText("P");

    expect(countPasted()).toBe(COUNT);
    expect([...new Set(seen)].filter((count) => count > 0)).toEqual([COUNT]);
    expect(onRows).toHaveBeenCalledTimes(1);
  });

  it("publishes the rows of its undo in one step", async () => {
    const { api, countPasted, seen, onRows } = setupMany();
    await api.pasteText("P");
    seen.length = 0;
    onRows.mockClear();

    await expect(api.history.undo()).resolves.toBe(true);

    expect(countPasted()).toBe(0);
    expect(seen.filter((count) => count > 0 && count < COUNT)).toEqual([]);
    expect(onRows).toHaveBeenCalledTimes(1);
  });

  it("asks and tells about each row before the row changes", async () => {
    const processRowUpdate = vi.fn((row: object) => row);
    const { table, api } = setupMany({ processRowUpdate });
    const saved: Array<[RowId, unknown]> = [];
    table.events.subscribe("rowUpdateSaved", ({ id }) => {
      saved.push([id, api.getCellValue(id, "name")]);
    });

    await api.pasteText("P");

    expect(processRowUpdate).toHaveBeenCalledTimes(COUNT);
    expect(saved).toEqual(MANY.map(({ id, name }) => [id, name]));
  });

  it("does not hold the other rows back for a slow row", async () => {
    let release: () => void = () => {};
    const opened = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { api, countPasted } = setupMany({
      async processRowUpdate(row, _oldRow, { rowId }) {
        if (rowId === 2) await opened;
        return row;
      },
    });

    const paste = api.pasteText("P");

    await vi.waitFor(() => expect(countPasted()).toBe(COUNT - 1));
    expect(api.getCellValue(2, "name")).toBe("r2");
    release();
    await paste;
    expect(countPasted()).toBe(COUNT);
  });

  it("does not add back a row that left the table while it waited", async () => {
    const { api, countPasted } = setupMany({
      processRowUpdate(row, _oldRow, { rowId }) {
        if (rowId === 2) {
          const removal = { id: 1, _action: "delete" as const };
          api.updateRows([removal]);
        }
        return row;
      },
    });

    await api.pasteText("P");

    expect(api.getRow(1)).toBeNull();
    expect(countPasted()).toBe(COUNT - 1);
  });

  it("stores a save that starts while the rows are stored", async () => {
    const { table, api } = setup({ rows: MANY });
    let chained: Promise<unknown> | null = null;
    table.events.subscribe("rowUpdateSaved", ({ id }) => {
      if (id === 1) chained = api.saveCellValues(2, { name: "second" });
    });

    await api.saveCellValues(1, { name: "first" });
    expect(api.getCellValue(1, "name")).toBe("first");
    await chained;

    expect(api.getCellValue(2, "name")).toBe("second");
  });
});

/** A table with the column `a` to copy from and the column `b` to paste into. */
function setupColumns(values: ReadonlyArray<string>) {
  const onClipboardCopy = vi.fn<(text: string) => void>();
  const rows = values.map((a, index) => ({
    id: index + 1,
    a,
    b: `old ${index + 1}`,
  }));
  const { api } = setup({
    rows,
    columns: [
      { field: "a", editable: true },
      { field: "b", editable: true },
    ],
    onClipboardCopy,
  });
  const select = (field: string) =>
    api.selectCellRange({ id: 1, field }, { id: values.length, field });
  const targets = () => rows.map(({ id }) => api.getCellValue(id, "b"));
  return { api, select, targets, onClipboardCopy };
}

describe("copy and paste of one column", () => {
  it.each([
    ["an empty last cell", ["A", ""]],
    ["three cells with an empty last one", ["A", "B", ""]],
    ["only empty cells", ["", ""]],
    ["an empty first cell", ["", "A"]],
  ])("keeps every cell with %s", async (_name, values) => {
    const { api, select, targets, onClipboardCopy } = setupColumns(values);
    select("a");
    await api.copySelection();
    const text = onClipboardCopy.mock.lastCall?.[0] ?? "";
    select("b");

    await api.pasteText(text);

    expect(targets()).toEqual(values);
  });

  it("ends without a line break if the last cell has a text", async () => {
    const { api, select, onClipboardCopy } = setupColumns(["A", "B"]);
    select("a");

    await api.copySelection();

    expect(onClipboardCopy).toHaveBeenCalledWith("A\nB");
  });

  it("gives an empty text for one empty cell", async () => {
    const { api, select, onClipboardCopy } = setupColumns([""]);
    select("a");

    await api.copySelection();

    expect(onClipboardCopy).toHaveBeenCalledWith("");
  });

  it("gives an empty text for one selected row with one empty cell", async () => {
    const onClipboardCopy = vi.fn<(text: string) => void>();
    const { api } = setup({
      rows: [{ id: 1, name: "" }],
      cellSelection: false,
      onClipboardCopy,
    });
    api.selectRow(1);

    await api.copySelection();

    expect(onClipboardCopy).toHaveBeenCalledWith("");
  });

  it("reads the last line break of a spreadsheet as no extra cell", async () => {
    const { api, select, targets } = setupColumns(["A", "B"]);
    select("b");

    await api.pasteText("P\n");

    expect(targets()).toEqual(["P", "P"]);
  });
});

describe("client select all after filtering", () => {
  const TWO_PEOPLE = [
    { id: 1, name: "Alice" },
    { id: 2, name: "Bob" },
  ];

  it("prunes filtered-out rows from selection and export when keepNonExistentRowsSelected is false", async () => {
    const { api } = setup({
      rows: TWO_PEOPLE,
      cellSelection: false,
      keepNonExistentRowsSelected: false,
    });
    api.setRowSelectionModel({ type: "exclude", ids: new Set() });

    api.setQuickFilterValues(["Alice"]);

    expect([...api.getSelectedRows().keys()]).toEqual([1]);
    expect(api.isRowSelected(1)).toBe(true);
    expect(api.isRowSelected(2)).toBe(false);
    expect(await api.getDataAsCsv({ includeHeaders: false })).toBe("Alice");
  });

  it("keeps hidden rows selected when keepNonExistentRowsSelected is true", () => {
    const { api } = setup({
      rows: TWO_PEOPLE,
      cellSelection: false,
      keepNonExistentRowsSelected: true,
    });
    api.setRowSelectionModel({ type: "exclude", ids: new Set() });

    api.setQuickFilterValues(["Alice"]);

    expect([...api.getSelectedRows().keys()]).toEqual([1, 2]);
    expect(api.isRowSelected(2)).toBe(true);
  });
});
