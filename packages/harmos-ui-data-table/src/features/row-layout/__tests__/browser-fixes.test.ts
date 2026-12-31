import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type RowOrderChange } from "../types";
import getReorderedRows from "../utils/get-reordered-rows";
import { keepTopRow } from "../utils/scroll-table";

const ROW_HEIGHT = 44;
const TABLE_HEIGHT = 440;

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
  vi.restoreAllMocks();
});

const makeRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `row ${index + 1}`,
  }));

function createRect(top: number, height: number): DOMRect {
  const box = {
    x: 0,
    y: top,
    width: 400,
    height,
    top,
    bottom: top + height,
    left: 0,
    right: 400,
  };
  return { ...box, toJSON: () => box };
}

/** A scroll area of a table with a height. The test moves its rows and its scroll position. */
function createViewport() {
  const place = { scrollTop: 0, rowsTop: 0 };
  const viewport = document.createElement("div");
  const rows = document.createElement("div");
  viewport.append(rows);
  document.body.append(viewport);
  cleanUps.push(() => viewport.remove());
  Object.defineProperties(viewport, {
    clientHeight: { get: () => TABLE_HEIGHT },
    clientWidth: { get: () => 400 },
    scrollHeight: { get: () => 200 * ROW_HEIGHT },
    scrollTop: {
      get: () => place.scrollTop,
      set: (value: number) => {
        place.scrollTop = value;
      },
    },
  });
  vi.spyOn(viewport, "getBoundingClientRect").mockReturnValue(
    createRect(0, TABLE_HEIGHT),
  );
  vi.spyOn(rows, "getBoundingClientRect").mockImplementation(() =>
    createRect(place.rowsTop, 200 * ROW_HEIGHT),
  );
  return { viewport, rows, place };
}

/** Returns the index of the row that covers a distance from the first row. */
function rowAt(table: Table, offset: number) {
  return table.selectors
    .rowPositions()
    .tops.findLastIndex((top) => top <= offset);
}

describe("render range of cards with a height", () => {
  it("follows the part of the screen and not scrollTop", () => {
    const { viewport, rows, place } = createViewport();
    const { table, start } = createTable({
      label: "Items",
      columns: [{ field: "name" }],
      rows: makeRows(200),
      pagination: false,
      layout: "cards",
      height: TABLE_HEIGHT,
      rowBufferPx: 0,
    });
    table.elements.viewport = viewport;
    table.elements.rows = rows;
    cleanUps.push(start());

    // The titles have scrolled away too, so the two distances differ.
    place.scrollTop = 4400;
    place.rowsTop = -1000;
    viewport.dispatchEvent(new Event("scroll"));

    const { firstRowIndex, lastRowIndex } = table.api.getRenderRange();
    expect(firstRowIndex).toBeLessThanOrEqual(rowAt(table, 1000));
    expect(firstRowIndex).toBeGreaterThan(rowAt(table, 500));
    expect(lastRowIndex).toBeGreaterThan(rowAt(table, 1000 + TABLE_HEIGHT));
    expect(lastRowIndex).toBeLessThan(rowAt(table, 4400));
  });
});

describe("keepTopRow", () => {
  it.each([
    { where: "above the view", id: 2, scrollTop: 496 },
    { where: "below the view", id: 50, scrollTop: 440 },
  ])(
    "sets scrollTop to $scrollTop after a row $where grows",
    async ({ id, scrollTop }) => {
      const { viewport, rows, place } = createViewport();
      const sizes = new Map<RowId, number>();
      const { table } = createTable({
        label: "Items",
        columns: [{ field: "name" }],
        rows: makeRows(100),
        pagination: false,
        height: TABLE_HEIGHT,
        getRowHeight: (params) => sizes.get(params.id) ?? ROW_HEIGHT,
      });
      table.elements.viewport = viewport;
      table.elements.rows = rows;
      // Ten rows are above the view.
      place.scrollTop = 440;
      place.rowsTop = -440;

      keepTopRow(table, () => {
        sizes.set(id, 100);
        table.api.resetRowHeights();
      });
      await Promise.resolve();

      expect(viewport.scrollTop).toBe(scrollTop);
    },
  );
});

const TEAMS = [
  { id: 1, team: "A", name: "a" },
  { id: 2, team: "B", name: "b" },
  { id: 3, team: "C", name: "c" },
  { id: 4, team: "A", name: "d" },
  { id: 5, team: "B", name: "e" },
];

function setupTeams(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "People",
    columns: [{ field: "team" }, { field: "name" }],
    rows: TEAMS,
    rowGroupingModel: ["team"],
    rowReordering: true,
    ...props,
  }).table;
}

/** Returns the groups in their order, each with its key and the ids of its rows. */
function groupsOf(table: Table) {
  const { nodes } = table.selectors.rowTree();
  const ids = nodes.get(ROOT_ROW_ID)?.children ?? [];
  return ids.map((id) => ({
    id,
    key: nodes.get(id)?.groupingKey,
    rows: [...(nodes.get(id)?.children ?? [])],
  }));
}

const groupOf = (table: Table, key: string) => {
  const group = groupsOf(table).find((item) => item.key === key);
  if (group === undefined) throw new Error(`no group ${key}`);
  return group.id;
};

const shape = (table: Table) =>
  groupsOf(table).map(({ key, rows }) => [key, rows]);

describe("the order of the other groups after a move", () => {
  it.each([
    { group: "C", index: 0, order: ["C", "A", "B"] },
    { group: "A", index: 2, order: ["B", "C", "A"] },
  ])("stays after group $group moves to $index", ({ group, index, order }) => {
    const table = setupTeams();

    table.api.setRowIndex(groupOf(table, group), index);

    expect(groupsOf(table).map(({ key }) => key)).toEqual(order);
  });

  it("stays after a row moves inside of its group", async () => {
    const table = setupTeams();

    await table.api.setRowPosition(4, 1, "above");

    expect(shape(table)).toEqual([
      ["A", [4, 1]],
      ["B", [2, 5]],
      ["C", [3]],
    ]);
  });
});

describe("getReorderedRows", () => {
  it("puts the moved rows at the end if the target is gone", () => {
    const table = createTable({
      label: "People",
      columns: [{ field: "name" }],
      rows: TEAMS,
    }).table;
    const { nodes } = table.selectors.rowTree();
    const source = nodes.get(2);
    const newParent = nodes.get(ROOT_ROW_ID);
    const moved = TEAMS[1];
    if (source == null || newParent == null || moved === undefined) {
      throw new Error("the tree misses a node");
    }
    const target = { ...source, id: "gone" };

    const rows = getReorderedRows(
      table,
      { source, target, position: "above", newParent },
      new Map([[2, moved]]),
    );

    expect(rows.map((row) => table.api.getRowId(row))).toEqual([1, 3, 4, 5, 2]);
  });
});

describe("onRowOrderChange after a move to another parent", () => {
  it.each([false, true])(
    "gives the old index with rows stored by processRowUpdate: %s",
    async (storesFirst) => {
      const onRowOrderChange = vi.fn<(change: RowOrderChange) => void>();
      const table: Table = setupTeams({
        onRowOrderChange,
        processRowUpdate: (newRow) => {
          if (storesFirst) table.api.updateRows([newRow]);
          return newRow;
        },
      });
      const oldParent = groupOf(table, "A");
      const newParent = groupOf(table, "B");

      // Row 4 is the second one of its group.
      await table.api.setRowPosition(4, 2, "above");

      expect(onRowOrderChange).toHaveBeenCalledTimes(1);
      expect(onRowOrderChange.mock.calls[0]?.[0]).toMatchObject({
        oldIndex: 1,
        targetIndex: 0,
        oldParent,
        newParent,
      });
    },
  );
});
