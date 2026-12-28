import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type DropPosition } from "../types";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

type Find = (table: Table) => RowId;

const is =
  (id: RowId): Find =>
  () =>
    id;

/** Finds a group by the keys from the top level down. */
const inGroup =
  (...keys: ReadonlyArray<string>): Find =>
  (table) => {
    let id: RowId = ROOT_ROW_ID;
    for (const key of keys) {
      const children: ReadonlyArray<RowId> =
        table.api.getRowNode(id)?.children ?? [];
      const next = children.find(
        (child) => table.api.getRowNode(child)?.groupingKey === key,
      );
      if (next === undefined) throw new Error(`no group ${key}`);
      id = next;
    }
    return id;
  };

/** Lists the children of each parent, so one value shows the order and the place of every row. */
function readTree(table: Table) {
  const { nodes } = table.selectors.rowTree();
  return [...nodes.values()].map(({ id, children }) => ({ id, children }));
}

function getTreeDataPath(row: object): ReadonlyArray<string> {
  const path: unknown = Reflect.get(row, "path");
  return Array.isArray(path) ? path.map(String) : [];
}

const FLAT: Partial<DataTableProps> = {
  rows: [{ id: 1 }, { id: 2 }, { id: 3 }],
};

const TREE: Partial<DataTableProps> = {
  rows: [
    { id: 1, path: ["P"] },
    { id: 2, path: ["P", "C"] },
    { id: 3, path: ["P", "C", "D"] },
    { id: 4, path: ["T"] },
    { id: 5, path: ["T", "C"] },
  ],
  treeData: true,
  getTreeDataPath,
  setTreeDataPath: (path, row) => ({ ...row, path: [...path] }),
};

/** Row 5 has no team, and row 6 has neither a team nor an area. */
const GROUPS: Partial<DataTableProps> = {
  rows: [
    { id: 1, team: "A", area: "x" },
    { id: 2, team: "A", area: "y" },
    { id: 3, team: "B", area: "x" },
    { id: 4, team: "B", area: "z" },
    { id: 5, team: null, area: "w" },
    { id: 6, team: null, area: null },
  ],
  rowGroupingModel: ["team", "area"],
};

const PIVOT: Partial<DataTableProps> = {
  rows: GROUPS.rows,
  initialState: {
    pivoting: {
      active: true,
      model: {
        rows: [{ field: "team" }],
        columns: [],
        values: [{ field: "id", aggFunc: "size" }],
      },
    },
  },
};

function setup(props: Partial<DataTableProps>) {
  const processRowUpdate = vi.fn((row: object) => row);
  const onRowOrderChange = vi.fn();
  const { table, start } = createTable({
    label: "Rows",
    columns: [{ field: "id" }, { field: "team" }, { field: "area" }],
    rowReordering: true,
    processRowUpdate,
    onRowOrderChange,
    ...props,
  });
  stops.push(start());
  return { table, processRowUpdate, onRowOrderChange };
}

interface RefusedMove {
  name: string;
  props: Partial<DataTableProps>;
  source: Find;
  target: Find;
  position: DropPosition;
}

describe("a move that the table refuses", () => {
  it.each<RefusedMove>([
    {
      name: "of a row that does not exist",
      props: FLAT,
      source: is(9),
      target: is(1),
      position: "above",
    },
    {
      name: "next to a row that does not exist",
      props: FLAT,
      source: is(1),
      target: is(9),
      position: "above",
    },
    {
      name: "of a row onto itself",
      props: FLAT,
      source: is(2),
      target: is(2),
      position: "below",
    },
    {
      name: "into a row of a table without groups",
      props: FLAT,
      source: is(1),
      target: is(3),
      position: "inside",
    },
    {
      name: "into the top level itself",
      props: TREE,
      source: is(2),
      target: is(ROOT_ROW_ID),
      position: "inside",
    },
    {
      name: "next to a pinned row",
      props: { ...FLAT, pinnedRows: { top: [{ id: "pinned" }] } },
      source: is(3),
      target: is("pinned"),
      position: "below",
    },
    {
      name: "of a pinned row",
      props: { ...FLAT, pinnedRows: { top: [{ id: "pinned" }] } },
      source: is("pinned"),
      target: is(3),
      position: "below",
    },
    {
      name: "of a tree row into its own child",
      props: TREE,
      source: is(1),
      target: is(2),
      position: "inside",
    },
    {
      name: "of a tree row next to a row two levels below it",
      props: TREE,
      source: is(1),
      target: is(3),
      position: "above",
    },
    {
      name: "of a tree row to a parent that has a child with its name",
      props: TREE,
      source: is(2),
      target: is(4),
      position: "inside",
    },
    {
      name: "of an inner group to the top level",
      props: GROUPS,
      source: inGroup("A", "x"),
      target: inGroup("B"),
      position: "above",
    },
    {
      name: "of an outer group into another outer group",
      props: GROUPS,
      source: inGroup("A"),
      target: inGroup("B"),
      position: "inside",
    },
    {
      name: "of an area group into an area group without a team",
      props: GROUPS,
      source: inGroup("A", "x"),
      target: inGroup("w"),
      position: "inside",
    },
    {
      name: "of a row into a group that holds only groups",
      props: GROUPS,
      source: is(1),
      target: inGroup("B"),
      position: "inside",
    },
    {
      name: "of a row between two inner groups",
      props: GROUPS,
      source: is(1),
      target: inGroup("B", "z"),
      position: "above",
    },
    {
      name: "of a group in an active pivot",
      props: PIVOT,
      source: inGroup("A"),
      target: inGroup("B"),
      position: "below",
    },
  ])("$name", async ({ props, source, target, position }) => {
    const { table, processRowUpdate, onRowOrderChange } = setup(props);
    const before = readTree(table);

    await table.api.setRowPosition(source(table), target(table), position);

    expect(readTree(table)).toEqual(before);
    expect(processRowUpdate).not.toHaveBeenCalled();
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("of a group that a server ordered", async () => {
    const rows = [
      { id: 1, team: "A" },
      { id: 2, team: "B" },
    ];
    const { table, onRowOrderChange } = setup({
      dataSource: {
        getRows: async () => ({ rows, rowCount: 2 }),
        getGroupKey: (row) => String(Reflect.get(row, "team")),
        getChildrenCount: () => 3,
      },
      rowGroupingModel: ["team"],
    });
    const topIds = () => table.api.getRowNode(ROOT_ROW_ID)?.children;
    await vi.waitFor(() => expect(topIds()).toEqual([1, 2]));
    expect(table.api.getRowNode(1)?.type).toBe("group");

    await table.api.setRowPosition(1, 2, "below");

    expect(topIds()).toEqual([1, 2]);
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("asks isValidRowReorder with both rows and the place", async () => {
    const isValidRowReorder = vi.fn(() => false);
    const { table } = setup({ ...TREE, isValidRowReorder });

    await table.api.setRowPosition(3, 4, "below");

    expect(isValidRowReorder).toHaveBeenCalledExactlyOnceWith({
      sourceNode: table.api.getRowNode(3),
      targetNode: table.api.getRowNode(4),
      dropPosition: "below",
      api: table.api,
    });
    expect(table.api.getRowNode(3)?.parentId).toBe(2);
  });

  it("does not ask isValidRowReorder for a move that is not possible", async () => {
    const isValidRowReorder = vi.fn(() => true);
    const { table } = setup({ ...TREE, isValidRowReorder });

    await table.api.setRowPosition(1, 2, "inside");

    expect(isValidRowReorder).not.toHaveBeenCalled();
  });
});

describe("a move that changes the groups of a row", () => {
  it.each<{
    name: string;
    source: Find;
    target: Find;
    position: DropPosition;
    id: RowId;
    expected: object;
  }>([
    {
      name: "a row next to a row of another inner group",
      source: is(1),
      target: is(4),
      position: "below",
      id: 1,
      expected: { id: 1, team: "B", area: "z" },
    },
    {
      name: "a row into another inner group",
      source: is(1),
      target: inGroup("B", "z"),
      position: "inside",
      id: 1,
      expected: { id: 1, team: "B", area: "z" },
    },
    {
      name: "a row to the rows without a group",
      source: is(1),
      target: is(6),
      position: "below",
      id: 1,
      expected: { id: 1, team: null, area: null },
    },
    {
      name: "a row without a group into an inner group",
      source: is(6),
      target: is(2),
      position: "above",
      id: 6,
      expected: { id: 6, team: "A", area: "y" },
    },
    {
      name: "a row into a group that has no team",
      source: is(1),
      target: is(5),
      position: "above",
      id: 1,
      expected: { id: 1, team: null, area: "w" },
    },
    {
      name: "an inner group next to an inner group of another team",
      source: inGroup("A", "y"),
      target: inGroup("B", "x"),
      position: "above",
      id: 2,
      expected: { id: 2, team: "B", area: "y" },
    },
  ])("writes the new keys into $name", async (move) => {
    const { table, processRowUpdate } = setup(GROUPS);

    await table.api.setRowPosition(
      move.source(table),
      move.target(table),
      move.position,
    );

    expect(table.api.getRow(move.id)).toEqual(move.expected);
    expect(processRowUpdate).toHaveBeenCalledOnce();
  });
});
