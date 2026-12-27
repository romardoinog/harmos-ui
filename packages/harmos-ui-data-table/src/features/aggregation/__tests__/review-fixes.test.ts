import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID } from "../../rows/types";

const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

describe("a function name that is a member of every object", () => {
  it("shows nothing for an unknown function", () => {
    const { table } = createTable({
      label: "Sales",
      rows: [{ id: 1, amount: 10 }],
      columns: [{ field: "amount", type: "number" }],
      aggregationModel: { amount: "constructor" },
    });

    expect(
      table.selectors.aggregation().get(ROOT_ROW_ID)?.amount,
    ).toBeUndefined();
  });
});

describe("a server pivot", () => {
  it("reads getAggregatedValue in its innermost rows", async () => {
    const { table, start } = createTable({
      label: "Sales",
      columns: [{ field: "name" }, { field: "total", type: "number" }],
      pivotModel: {
        rows: [{ field: "name" }],
        columns: [],
        values: [{ field: "total", aggFunc: "sum" }],
      },
      pivotActive: true,
      aggregationFunctions: { sum: {} },
      dataSource: {
        getRows: () =>
          Promise.resolve({
            rows: [{ id: 1, name: "a", sumTotal: 20 }],
            rowCount: 1,
          }),
        getAggregatedValue: (row) => Reflect.get(row, "sumTotal"),
      },
    });
    stops.push(start());
    await vi.advanceTimersByTimeAsync(1000);

    expect(table.api.getCellValue(1, JSON.stringify(["total"]))).toBe(20);
  });
});

describe("a group with a function that follows the sort", () => {
  it.each([
    { name: "the app reads the sorted rows", isReading: true, pages: true },
    { name: "it reads them without pages", isReading: true, pages: false },
    { name: "the app reads nothing", isReading: false, pages: true },
  ])("takes the new order when $name in onSortModelChange", (given) => {
    const onRead = vi.fn<() => void>();
    const { table } = createTable({
      label: "Sales",
      rows: [1, 2, 3].map((id) => ({ id, team: "red", amount: id })),
      columns: [{ field: "team" }, { field: "amount", type: "number" }],
      rowGroupingModel: ["team"],
      aggregationModel: { amount: "first" },
      aggregationFunctions: {
        first: { apply: ({ values }) => values[0], applySorting: true },
      },
      pagination: given.pages,
      onSortModelChange: () => onRead(),
    });
    if (given.isReading) {
      onRead.mockImplementation(() => {
        table.api.getSortedRowIds();
      });
    }
    const groupId = table.api.getRowNode(ROOT_ROW_ID)?.children?.[0];
    if (groupId === undefined) throw new Error("No group");
    const read = (id: typeof groupId) =>
      table.selectors.aggregation().get(id)?.amount?.value;
    expect(read(groupId)).toBe(1);

    table.api.setSortModel([{ field: "amount", sort: "desc" }]);

    expect(onRead).toHaveBeenCalledTimes(1);
    expect(read(groupId)).toBe(3);
    expect(read(ROOT_ROW_ID)).toBe(3);
  });
});

/** The `n` of a row falls while its id grows, so a sort by `n` turns the rows around. */
const RANKED_ROWS = [1, 2, 3, 4].map((id) => ({
  id,
  team: id % 2 === 1 ? "a" : "b",
  n: 10 - id,
}));

/** A table that sorts by `n` and sums a column whose `valueGetter` reads the order. */
function setupRanks(props: Partial<DataTableProps>) {
  const { table } = createTable({
    label: "Ranks",
    rows: RANKED_ROWS,
    columns: [
      { field: "team" },
      { field: "n", type: "number" },
      {
        field: "rank",
        type: "number",
        valueGetter: (_value, row, _column, api) => {
          const ids = api.getSortedRowIds();
          const leafIds = ids.filter((id) => typeof id === "number");
          return leafIds.indexOf(Number(Reflect.get(row, "id")));
        },
      },
    ],
    aggregationModel: { rank: "sum" },
    initialState: { sorting: { sortModel: [{ field: "n", sort: "asc" }] } },
    ...props,
  });
  /** The rows of the app in their order, without the rows of the groups. */
  const order = () =>
    table.api.getSortedRowIds().filter((id) => typeof id === "number");
  /** The sum of each row at the top of the tree. */
  const sums = (field = "rank") =>
    (table.api.getRowNode(ROOT_ROW_ID)?.children ?? []).map(
      (id) => table.selectors.aggregation().get(id)?.[field]?.value,
    );
  return { order, sums };
}

describe("an aggregated column whose valueGetter reads the order", () => {
  const GROUPED: Partial<DataTableProps> = { rowGroupingModel: ["team"] };
  const TREE: Partial<DataTableProps> = {
    treeData: true,
    getTreeDataPath: (row) => {
      const id = String(Reflect.get(row, "id"));
      return id === "1" ? [id] : ["1", id];
    },
  };

  // The sums are the same for the order of the app and for the sorted order.
  const CASES = [
    { name: "a grouped table", props: GROUPED, ids: [3, 1, 4, 2], sum: [1, 5] },
    { name: "a tree table", props: TREE, ids: [1, 4, 3, 2], sum: [6] },
  ];

  it.each(CASES)("gives the order and the sums of $name", (given) => {
    const { order, sums } = setupRanks(given.props);

    expect(order()).toEqual(given.ids);
    expect(sums()).toEqual(given.sum);
  });

  it.each(CASES)("gives them for $name if the sums are read first", (given) => {
    const { order, sums } = setupRanks(given.props);

    expect(sums()).toEqual(given.sum);
    expect(order()).toEqual(given.ids);
  });

  it("sorts groups by the sums of a column that reads no order", () => {
    const { order, sums } = setupRanks({
      ...GROUPED,
      aggregationModel: { n: "sum" },
    });

    // The sum of `b` is 14 and the sum of `a` is 16.
    expect(order()).toEqual([4, 2, 3, 1]);
    expect(sums("n")).toEqual([16, 14]);
  });
});
