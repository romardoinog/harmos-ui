import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { type RowOrderChange } from "../types";

const cleanUps: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const ROWS = [
  { id: 1, team: "A", name: "a", note: "n1" },
  { id: 2, team: "B", name: "b", note: "n2" },
  { id: 3, team: "C", name: "c", note: "n3" },
  { id: 4, team: "A", name: "d", note: "n4" },
];

function setup(props: Partial<DataTableProps>) {
  const { table, start } = createTable({
    label: "People",
    columns: [{ field: "team" }, { field: "name" }, { field: "note" }],
    rows: ROWS,
    rowReordering: true,
    ...props,
  });
  cleanUps.push(start());
  return table;
}

const setupTeams = (props: Partial<DataTableProps> = {}) =>
  setup({ rowGroupingModel: ["team"], ...props });

/** Runs every promise that is ready. */
const flush = () => vi.advanceTimersByTimeAsync(0);

/** Creates a `processRowUpdate` that answers with the row it got, but only after `open`. */
function createHeldSave() {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  const processRowUpdate = vi.fn(async (newRow: object, _oldRow: object) => {
    await opened;
    return newRow;
  });
  return { processRowUpdate, open: () => open() };
}

function readField(table: Table, id: RowId, field: string): unknown {
  const row = table.api.getRow(id);
  if (row == null) throw new Error(`no row ${id}`);
  return Reflect.get(row, field);
}

function parentOf(table: Table, id: RowId): RowId {
  const parentId = table.api.getRowNode(id)?.parentId ?? null;
  if (parentId == null) throw new Error(`no parent of ${id}`);
  return parentId;
}

/** Returns the key of the group that holds a row. */
const groupKeyOf = (table: Table, id: RowId) =>
  table.api.getRowNode(parentOf(table, id))?.groupingKey;

describe("a row whose move to another group is being saved", () => {
  it("keeps a newer value of another field from updateRows", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const table = setupTeams({ processRowUpdate });
    const newer = { id: 4, note: "newer" };

    const move = table.api.setRowPosition(4, 2, "above");
    table.api.updateRows([newer]);
    open();
    await move;

    expect(table.api.getRow(4)).toEqual({
      id: 4,
      team: "B",
      name: "d",
      note: "newer",
    });
    expect(groupKeyOf(table, 4)).toBe("B");
  });

  it("saves an edit of another field only after the move, and keeps both", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const table = setupTeams({ processRowUpdate });

    const move = table.api.setRowPosition(4, 2, "above");
    const edit = table.api.saveCellValues(4, { note: "edited" });
    await flush();
    expect(processRowUpdate).toHaveBeenCalledTimes(1);

    open();
    await Promise.all([move, edit]);

    const saved = { id: 4, team: "B", name: "d", note: "edited" };
    expect(processRowUpdate).toHaveBeenCalledTimes(2);
    expect(processRowUpdate.mock.calls[1]?.[0]).toEqual(saved);
    expect(table.api.getRow(4)).toEqual(saved);
    expect(groupKeyOf(table, 4)).toBe("B");
  });

  it("stays away if the app deletes it", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const table = setupTeams({ processRowUpdate });
    const removed = { id: 4, _action: "delete" as const };

    const move = table.api.setRowPosition(4, 2, "above");
    table.api.updateRows([removed]);
    open();
    await move;

    expect(table.api.getRow(4)).toBeNull();
    expect(table.api.getRowsCount()).toBe(3);
  });

  it.each([
    { where: "a third group", targetId: 3, team: "C" },
    { where: "its first group", targetId: 1, team: "A" },
  ])("follows a second move to $where", async ({ targetId, team }) => {
    let open = () => {};
    const opened = new Promise<void>((resolve) => {
      open = resolve;
    });
    const table = setupTeams({
      // Only the first move is slow, so its answer could come last.
      processRowUpdate: async (newRow) => {
        if (Reflect.get(newRow, "team") === "B") await opened;
        return newRow;
      },
    });

    const first = table.api.setRowPosition(4, 2, "above");
    const second = table.api.setRowPosition(4, targetId, "above");
    await flush();
    open();
    await Promise.all([first, second]);

    expect(readField(table, 4, "team")).toBe(team);
    expect(groupKeyOf(table, 4)).toBe(team);
  });
});

describe("the answer to a move to another group", () => {
  it("changes only the fields that it names", async () => {
    const table = setupTeams({
      processRowUpdate: () =>
        Promise.resolve({ id: 4, team: "B", note: "server" }),
    });

    await table.api.setRowPosition(4, 2, "above");

    expect(table.api.getRow(4)).toEqual({
      id: 4,
      team: "B",
      name: "d",
      note: "server",
    });
  });

  it("deletes the row with the delete action", async () => {
    const answer = { id: 4, _action: "delete" };
    const table = setupTeams({
      processRowUpdate: () => Promise.resolve(answer),
    });

    await table.api.setRowPosition(4, 2, "above");

    expect(table.api.getRow(4)).toBeNull();
    expect(table.api.getRowsCount()).toBe(3);
  });

  it("puts the row back into its old group if it has the old group", async () => {
    const table: Table = setupTeams({
      processRowUpdate: (newRow, oldRow) => {
        table.api.updateRows([newRow]);
        return Promise.resolve({ ...oldRow });
      },
    });

    await table.api.setRowPosition(4, 2, "above");

    expect(table.api.getRow(4)).toEqual(ROWS[3]);
    expect(groupKeyOf(table, 4)).toBe("A");
  });
});

it("reports a groupingValueSetter that throws once, and keeps the group", async () => {
  const error = new Error("no such group");
  const onProcessRowUpdateError = vi.fn<(error: unknown) => void>();
  const table = setupTeams({
    columns: [
      {
        field: "team",
        groupingValueSetter: () => {
          throw error;
        },
      },
      { field: "name" },
    ],
    processRowUpdate: (newRow) => Promise.resolve(newRow),
    onProcessRowUpdateError,
  });

  await table.api.setRowPosition(4, 2, "above");

  expect(onProcessRowUpdateError).toHaveBeenCalledTimes(1);
  expect(onProcessRowUpdateError).toHaveBeenCalledWith(error);
  expect(groupKeyOf(table, 4)).toBe("A");
});

describe("a move to another group while updates wait for throttleRowsMs", () => {
  it.each<{ method: string; edit: (api: Table["api"]) => unknown }>([
    {
      method: "updateRows",
      edit: (api) => {
        const change = { id: 4, note: "edited" };
        api.updateRows([change]);
      },
    },
    {
      method: "saveCellValues",
      edit: (api) => api.saveCellValues(4, { note: "edited" }),
    },
  ])("keeps the new group and an edit with $method", async ({ edit }) => {
    const table = setupTeams({
      throttleRowsMs: 40,
      processRowUpdate: (newRow) => Promise.resolve(newRow),
    });
    // The first update applies at once and starts the interval. The edit then waits.
    const first = { id: 1, note: "first" };
    table.api.updateRows([first]);
    await edit(table.api);
    expect(readField(table, 4, "note")).toBe("n4");

    await table.api.setRowPosition(4, 2, "above");
    await vi.advanceTimersByTimeAsync(40);

    expect(table.api.getRow(4)).toEqual({
      id: 4,
      team: "B",
      name: "d",
      note: "edited",
    });
    expect(groupKeyOf(table, 4)).toBe("B");
  });
});

describe("a move to a group whose key is not the value of the cell", () => {
  const CASES: ReadonlyArray<{
    kind: string;
    column: DataTableColumn;
    rows: ReadonlyArray<object>;
    setKey: NonNullable<DataTableColumn["groupingValueSetter"]>;
  }> = [
    {
      kind: "a multiSelect column with lists",
      column: {
        field: "tags",
        type: "multiSelect",
        valueOptions: ["Red", "Blue", "Green"],
      },
      rows: [
        { id: 1, tags: ["Red", "Blue"] },
        { id: 2, tags: ["Green"] },
      ],
      setKey: (key, row) => ({ ...row, tags: String(key).split(",") }),
    },
    {
      kind: "a column with a valueGetter",
      column: {
        field: "size",
        valueGetter: (_value, row) =>
          Number(Reflect.get(row, "count")) > 10 ? "big" : "small",
      },
      rows: [
        { id: 1, count: 1 },
        { id: 2, count: 20 },
      ],
      setKey: (key, row) => ({ ...row, count: key === "big" ? 20 : 1 }),
    },
  ];

  it.each(CASES)(
    "is refused for $kind without groupingValueSetter",
    async ({ column, rows }) => {
      const processRowUpdate = vi.fn((newRow: object) =>
        Promise.resolve(newRow),
      );
      const table = setup({
        columns: [column],
        rows,
        rowGroupingModel: [column.field],
        processRowUpdate,
      });
      const oldGroup = parentOf(table, 1);
      expect(parentOf(table, 2)).not.toBe(oldGroup);

      await table.api.setRowPosition(1, 2, "below");

      expect(parentOf(table, 1)).toBe(oldGroup);
      expect(table.api.getRow(1)).toEqual(rows[0]);
      expect(processRowUpdate).not.toHaveBeenCalled();
    },
  );

  it.each(CASES)(
    "works for $kind with groupingValueSetter",
    async ({ column, rows, setKey }) => {
      const table = setup({
        columns: [{ ...column, groupingValueSetter: setKey }],
        rows,
        rowGroupingModel: [column.field],
        processRowUpdate: (newRow) => Promise.resolve(newRow),
      });
      const newGroup = parentOf(table, 2);
      expect(parentOf(table, 1)).not.toBe(newGroup);

      await table.api.setRowPosition(1, 2, "below");

      expect(parentOf(table, 1)).toBe(newGroup);
    },
  );
});

describe("a move that waits for a running save of its row", () => {
  it("does not run if the app replaced all rows meanwhile", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const table = setupTeams({ processRowUpdate });

    const edit = table.api.saveCellValues(1, { name: "edited" });
    const move = table.api.setRowPosition(1, 2, "below");
    await flush();
    table.api.setRows([]);
    table.api.setRows(ROWS.map((row) => ({ ...row })));
    open();
    await Promise.all([edit, move]);

    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(readField(table, 1, "team")).toBe("A");
    expect(groupKeyOf(table, 1)).toBe("A");
  });

  const TREE: Partial<DataTableProps> = {
    columns: [{ field: "name" }],
    treeData: true,
    getTreeDataPath: (row) => {
      const path: unknown = Reflect.get(row, "path");
      return Array.isArray(path) ? path.map(String) : [];
    },
    setTreeDataPath: (path, row) => ({ ...row, path: [...path] }),
  };

  it("leaves the children in place if the app replaced their parent", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const onRowOrderChange = vi.fn<(change: RowOrderChange) => void>();
    const table = setup({
      ...TREE,
      rows: [
        { id: 1, path: ["P"], name: "parent" },
        { id: 2, path: ["P", "C"], name: "child" },
        { id: 3, path: ["T"], name: "target" },
      ],
      processRowUpdate,
      onRowOrderChange,
    });

    const edit = table.api.saveCellValues(2, { name: "edited" });
    const move = table.api.setRowPosition(1, 3, "inside");
    await flush();
    const removed = { id: 1, _action: "delete" as const };
    const replacement = { id: 1, path: ["P"], name: "another parent" };
    table.api.updateRows([removed]);
    table.api.updateRows([replacement]);
    open();
    await Promise.all([edit, move]);

    expect(readField(table, 2, "path")).toEqual(["P", "C"]);
    const sentPaths = processRowUpdate.mock.calls.map(([newRow]): unknown =>
      Reflect.get(newRow, "path"),
    );
    expect(sentPaths).toEqual([["P", "C"]]);
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("moves a generated step of a tree after the save of its row", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const table = setup({
      ...TREE,
      rows: [
        { id: 2, path: ["G", "C"], name: "child" },
        { id: 3, path: ["T"], name: "target" },
      ],
      processRowUpdate,
    });

    const edit = table.api.saveCellValues(2, { name: "edited" });
    const move = table.api.setRowPosition(parentOf(table, 2), 3, "inside");
    await flush();
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    open();
    await Promise.all([edit, move]);

    expect(table.api.getRow(2)).toEqual({
      id: 2,
      path: ["T", "G", "C"],
      name: "edited",
    });
  });

  it("moves an inner group to another outer group after the save of its row", async () => {
    const { processRowUpdate, open } = createHeldSave();
    const table = setup({
      columns: [{ field: "team" }, { field: "area" }, { field: "name" }],
      rows: [
        { id: 1, team: "A", area: "x", name: "a" },
        { id: 2, team: "B", area: "y", name: "b" },
      ],
      rowGroupingModel: ["team", "area"],
      processRowUpdate,
    });
    const teamB = parentOf(table, parentOf(table, 2));

    const edit = table.api.saveCellValues(1, { name: "edited" });
    const move = table.api.setRowPosition(parentOf(table, 1), teamB, "inside");
    await flush();
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    open();
    await Promise.all([edit, move]);

    expect(table.api.getRow(1)).toEqual({
      id: 1,
      team: "B",
      area: "x",
      name: "edited",
    });
    expect(parentOf(table, parentOf(table, 1))).toBe(teamB);
  });
});

describe("scrollToIndexes with an open detail panel higher than the view", () => {
  const ROW_HEIGHT = 44;
  const TABLE_HEIGHT = 440;
  const PANEL_HEIGHT = 500;
  const ROW_COUNT = 100;

  /** The scroll area of a table with a height, because the DOM of the tests has no layout. */
  function createViewport() {
    const viewport = document.createElement("div");
    let scrollTop = 0;
    Object.defineProperties(viewport, {
      clientHeight: { get: () => TABLE_HEIGHT },
      clientWidth: { get: () => 1000 },
      scrollHeight: { get: () => ROW_COUNT * ROW_HEIGHT + PANEL_HEIGHT },
      scrollTop: {
        get: () => scrollTop,
        set: (value: number) => {
          scrollTop = value;
        },
      },
    });
    document.body.append(viewport);
    cleanUps.push(() => viewport.remove());
    return viewport;
  }

  it("does not scroll to a row that is in view already", () => {
    const { table, start } = createTable({
      label: "Items",
      columns: [{ field: "name" }],
      rows: Array.from({ length: ROW_COUNT }, (_, index) => ({
        id: index + 1,
        name: `row ${index + 1}`,
      })),
      pagination: false,
      layout: "table",
      height: TABLE_HEIGHT,
      getDetailPanelContent: () => "details",
      getDetailPanelHeight: () => PANEL_HEIGHT,
      initialState: { detailPanel: { expandedRowIds: [4] } },
    });
    const viewport = createViewport();
    table.elements.viewport = viewport;
    cleanUps.push(start());
    // The first row is above the view, and the fourth one stands from 132 to 176 pixels.
    table.api.scroll({ top: ROW_HEIGHT });

    const hasScrolled = table.api.scrollToIndexes({ rowIndex: 3 });

    expect(hasScrolled).toBe(false);
    expect(viewport.scrollTop).toBe(ROW_HEIGHT);
    expect(table.api.getScrollPosition().top).toBe(ROW_HEIGHT);
  });
});
