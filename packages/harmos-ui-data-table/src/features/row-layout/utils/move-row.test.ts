import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type DropPosition, type RowOrderChange } from "../types";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function setup(props: Partial<DataTableProps> = {}) {
  const onRowOrderChange = vi.fn<(change: RowOrderChange) => void>();
  const { table, start } = createTable({
    label: "Rows",
    columns: [{ field: "team" }, { field: "area" }, { field: "name" }],
    rows: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
    rowReordering: true,
    onRowOrderChange,
    ...props,
  });
  stops.push(start());
  return { table, onRowOrderChange };
}

const childrenOf = (table: Table, id: RowId = ROOT_ROW_ID) =>
  table.api.getRowNode(id)?.children ?? null;

/** Returns the id of a group by its key, among the children of a parent. */
function groupOf(table: Table, key: string, parentId: RowId = ROOT_ROW_ID) {
  const id = childrenOf(table, parentId)?.find(
    (child) => table.api.getRowNode(child)?.groupingKey === key,
  );
  if (id === undefined) throw new Error(`no group ${key}`);
  return id;
}

describe("setRowIndex", () => {
  it.each([
    {
      name: "an index below 0 means the start",
      index: -5,
      order: [2, 1, 3, 4],
      at: 0,
    },
    {
      name: "an index after the last one means the end",
      index: 99,
      order: [1, 3, 4, 2],
      at: 3,
    },
    {
      name: "an index on another page counts",
      index: 2,
      order: [1, 3, 2, 4],
      at: 2,
    },
  ])("$name", ({ index, order, at }) => {
    const { table, onRowOrderChange } = setup({
      pageSizeOptions: [2],
      initialState: { pagination: { paginationModel: { pageSize: 2 } } },
    });

    table.api.setRowIndex(2, index);

    expect(childrenOf(table)).toEqual(order);
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
      row: { id: 2 },
      oldIndex: 1,
      targetIndex: at,
      oldParent: null,
      newParent: null,
    });
  });

  it.each<{
    name: string;
    id: RowId;
    index: number;
    props: Partial<DataTableProps>;
  }>([
    { name: "the place that the row has", id: 2, index: 1, props: {} },
    { name: "a row that does not exist", id: 9, index: 0, props: {} },
    {
      name: "a move that isValidRowReorder refuses",
      id: 2,
      index: 0,
      props: { isValidRowReorder: () => false },
    },
  ])("changes nothing for $name", ({ id, index, props }) => {
    const { table, onRowOrderChange } = setup(props);

    table.api.setRowIndex(id, index);

    expect(childrenOf(table)).toEqual([1, 2, 3, 4]);
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("counts only the rows of the same group", () => {
    const { table, onRowOrderChange } = setup({
      rows: [
        { id: 1, team: "A" },
        { id: 2, team: "B" },
        { id: 3, team: "B" },
        { id: 4, team: "B" },
      ],
      rowGroupingModel: ["team"],
    });
    const group = groupOf(table, "B");

    table.api.setRowIndex(4, 0);

    expect(childrenOf(table, group)).toEqual([4, 2, 3]);
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
      row: { id: 4, team: "B" },
      oldIndex: 2,
      targetIndex: 0,
      oldParent: group,
      newParent: group,
    });
  });
});

describe("a move under the same parent", () => {
  it("reports nothing if the row stands at that place already", async () => {
    const { table, onRowOrderChange } = setup();

    await table.api.setRowPosition(2, 1, "below");
    await table.api.setRowPosition(2, 3, "above");

    expect(childrenOf(table)).toEqual([1, 2, 3, 4]);
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("only tells the app about it with a data source", async () => {
    const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const { table, onRowOrderChange } = setup({
      rows: undefined,
      dataSource: { getRows: async () => ({ rows, rowCount: 3 }) },
    });
    await vi.waitFor(() => expect(childrenOf(table)).toEqual([1, 2, 3]));

    await table.api.setRowPosition(3, 1, "above");

    // The server owns the order, so the app saves the change and loads the rows again.
    expect(childrenOf(table)).toEqual([1, 2, 3]);
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
      row: { id: 3 },
      oldIndex: 2,
      targetIndex: 0,
      oldParent: null,
      newParent: null,
    });
  });
});

describe("a move in a tree", () => {
  function setupTree(props: Partial<DataTableProps> = {}) {
    const processRowUpdate = vi.fn((row: object, _oldRow: object) => row);
    const tree = setup({
      columns: [{ field: "name" }],
      rows: [
        { id: 1, path: ["P"] },
        { id: 2, path: ["P", "C"] },
        { id: 3, path: ["P", "C", "D"] },
        { id: 4, path: ["T"] },
        { id: 5, path: ["T", "X"] },
        { id: 6, path: ["T", "Y"] },
      ],
      treeData: true,
      getTreeDataPath: (row) => {
        const path: unknown = Reflect.get(row, "path");
        return Array.isArray(path) ? path.map(String) : [];
      },
      setTreeDataPath: (path, row) => ({ ...row, path: [...path] }),
      processRowUpdate,
      ...props,
    });
    return { ...tree, processRowUpdate };
  }

  it.each<{ targetId: RowId; position: DropPosition; order: Array<RowId> }>([
    { targetId: 5, position: "above", order: [2, 5, 6] },
    { targetId: 5, position: "below", order: [5, 2, 6] },
    { targetId: 6, position: "below", order: [5, 6, 2] },
    { targetId: 4, position: "inside", order: [5, 6, 2] },
  ])(
    "puts a row $position row $targetId and takes its children along",
    async ({ targetId, position, order }) => {
      const { table, onRowOrderChange, processRowUpdate } = setupTree();

      await table.api.setRowPosition(2, targetId, position);

      expect(childrenOf(table, 4)).toEqual(order);
      expect(childrenOf(table, 2)).toEqual([3]);
      expect(processRowUpdate.mock.calls.map(([row]) => row)).toEqual([
        { id: 2, path: ["T", "C"] },
        { id: 3, path: ["T", "C", "D"] },
      ]);
      expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
        row: { id: 2, path: ["T", "C"] },
        oldIndex: 0,
        targetIndex: order.indexOf(2),
        oldParent: 1,
        newParent: 4,
      });
    },
  );

  it("gives a null parent for a move to the top level", async () => {
    const { table, onRowOrderChange } = setupTree();

    await table.api.setRowPosition(2, 4, "above");

    expect(childrenOf(table)).toEqual([1, 2, 4]);
    expect(table.api.getRow(3)).toEqual({ id: 3, path: ["C", "D"] });
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
      row: { id: 2, path: ["C"] },
      oldIndex: 0,
      targetIndex: 1,
      oldParent: 1,
      newParent: null,
    });
  });

  it("puts a row at the end of its own parent with `inside`, without a save", async () => {
    const { table, onRowOrderChange, processRowUpdate } = setupTree();

    await table.api.setRowPosition(5, 4, "inside");

    expect(childrenOf(table, 4)).toEqual([6, 5]);
    expect(processRowUpdate).not.toHaveBeenCalled();
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
      row: { id: 5, path: ["T", "X"] },
      oldIndex: 0,
      targetIndex: 1,
      oldParent: 4,
      newParent: 4,
    });
  });
});

describe("a move to another group", () => {
  const GROUPS: Partial<DataTableProps> = {
    rows: [
      { id: 1, team: "A", area: "x", name: "a" },
      { id: 2, team: "A", area: "x", name: "b" },
      { id: 3, team: "A", area: "y", name: "c" },
      { id: 4, team: "B", area: "z", name: "d" },
    ],
    rowGroupingModel: ["team", "area"],
  };

  it("reports a null row and the new id for a group", async () => {
    const { table, onRowOrderChange } = setup(GROUPS);
    const oldParent = groupOf(table, "A");
    const newParent = groupOf(table, "B");

    await table.api.setRowPosition(
      groupOf(table, "x", oldParent),
      newParent,
      "inside",
    );

    const moved = groupOf(table, "x", newParent);
    expect(childrenOf(table, moved)).toEqual([1, 2]);
    expect(childrenOf(table, oldParent)).toHaveLength(1);
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith({
      row: null,
      oldIndex: 0,
      targetIndex: 1,
      oldParent,
      newParent,
    });
  });

  it("rejects with the error of the save if no handler takes it", async () => {
    const cause = new Error("offline");
    const { table, onRowOrderChange } = setup({
      ...GROUPS,
      processRowUpdate: () => Promise.reject(cause),
    });

    await expect(table.api.setRowPosition(1, 4, "above")).rejects.toBe(cause);

    expect(table.api.getRow(1)).toEqual(GROUPS.rows?.[0]);
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("leaves only the rows of a group behind whose save fails", async () => {
    const cause = new Error("offline");
    const onProcessRowUpdateError = vi.fn();
    const { table } = setup({
      ...GROUPS,
      processRowUpdate: async (newRow, _oldRow, { rowId }) => {
        if (rowId === 2) throw cause;
        return newRow;
      },
      onProcessRowUpdateError,
    });
    const teamA = groupOf(table, "A");
    const teamB = groupOf(table, "B");

    await table.api.setRowPosition(groupOf(table, "x", teamA), teamB, "inside");

    expect(childrenOf(table, groupOf(table, "x", teamB))).toEqual([1]);
    expect(childrenOf(table, groupOf(table, "x", teamA))).toEqual([2]);
    expect(onProcessRowUpdateError).toHaveBeenCalledExactlyOnceWith(cause);
  });

  it("stores the object itself for a `replace` answer", async () => {
    const stored = { id: 1, team: "B", area: "z", name: "server" };
    const { table, onRowOrderChange } = setup({
      ...GROUPS,
      processRowUpdate: () => ({ _action: "replace", row: stored }),
    });

    await table.api.setRowPosition(1, 4, "below");

    expect(table.api.getRow(1)).toBe(stored);
    expect(childrenOf(table, table.api.getRowNode(4)?.parentId ?? "")).toEqual([
      4, 1,
    ]);
    expect(onRowOrderChange.mock.calls[0]?.[0].row).toBe(stored);
  });

  it("moves the row again after a save that failed", async () => {
    let isOffline = true;
    const { table } = setup({
      ...GROUPS,
      processRowUpdate: async (newRow) => {
        if (isOffline) throw new Error("offline");
        return newRow;
      },
      onProcessRowUpdateError: () => {},
    });

    await table.api.setRowPosition(1, 4, "above");
    expect(table.api.getRow(1)).toMatchObject({ team: "A" });
    isOffline = false;
    await table.api.setRowPosition(1, 4, "above");

    expect(table.api.getRow(1)).toMatchObject({ team: "B", area: "z" });
  });
});
