import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type PivotModel } from "../../pivoting/types";
import { ROOT_ROW_ID, type RowNode } from "../../rows/types";
import { type SortModel } from "../../sorting/types";
import { GROUPING_FIELD, type GroupingColumn } from "../types";

const SALES = [
  { id: 1, country: "PH", amount: 10 },
  { id: 2, country: "JP", amount: 5 },
  { id: 3, country: "PH", amount: 20 },
];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "country" },
  { field: "amount", type: "number" },
];

/** Returns the nodes at the top level, in the order of the sort. */
function topNodes(table: Table): Array<RowNode> {
  const nodes: Array<RowNode> = [];
  for (const id of table.api.getSortedRowIds()) {
    const node = table.api.getRowNode(id);
    if (node?.parentId === ROOT_ROW_ID) nodes.push(node);
  }
  return nodes;
}

const topKeys = (table: Table) =>
  topNodes(table).map(({ groupingKey }) => groupingKey);

describe("a render with an inline groupingColDef", () => {
  // The other props stay the same objects, as in an app that keeps them outside of the render.
  const BASE: DataTableProps = {
    label: "Sales",
    rows: SALES,
    columns: COLUMNS,
    rowGroupingModel: ["country"],
    aggregationModel: { amount: "sum" },
  };
  const BY_GROUP: SortModel = [{ field: GROUPING_FIELD, sort: "asc" }];

  it.each<{
    name: string;
    sortModel: SortModel;
    create: () => DataTableProps["groupingColDef"];
  }>([
    {
      name: "an object without a sort",
      sortModel: [],
      create: () => ({ headerName: "Country", width: 200 }),
    },
    {
      name: "an object with a sort",
      sortModel: BY_GROUP,
      create: () => ({ headerName: "Country", width: 200 }),
    },
    {
      name: "a function with a sort",
      sortModel: BY_GROUP,
      create: () => () => ({ headerName: "Country", width: 200 }),
    },
  ])(
    "keeps the sorted ids the same array with $name",
    ({ sortModel, create }) => {
      const render = (): DataTableProps => ({
        ...BASE,
        sortModel,
        groupingColDef: create(),
        getAggregationPosition: (node) => (node == null ? "footer" : "inline"),
      });
      const { table, updateProps } = createTable(render());
      const before = table.api.getSortedRowIds();

      updateProps(render());

      expect(table.api.getSortedRowIds()).toBe(before);
    },
  );

  it("sorts again if the new function returns another comparator", () => {
    const render = (column: GroupingColumn): DataTableProps => ({
      ...BASE,
      sortModel: BY_GROUP,
      groupingColDef: () => column,
    });
    const { table, updateProps } = createTable(render({}));
    expect(topKeys(table)).toEqual(["JP", "PH"]);

    updateProps(
      render({ sortComparator: (a, b) => String(b).localeCompare(String(a)) }),
    );

    expect(topKeys(table)).toEqual(["PH", "JP"]);
  });
});

describe("groups of two times of one day", () => {
  const ROWS = [
    { id: 1, at: new Date(2026, 4, 2, 9) },
    { id: 2, at: new Date(2026, 4, 2, 17) },
  ];

  it.each([
    { type: "date", groups: [[1, 2]] },
    { type: "dateTime", groups: [[1], [2]] },
  ] as const)("holds the rows $groups in a $type column", (given) => {
    const { table } = createTable({
      label: "Visits",
      rows: ROWS,
      columns: [{ field: "at", type: given.type }],
      rowGroupingModel: ["at"],
    });

    expect(topNodes(table).map(({ children }) => children)).toEqual(
      given.groups,
    );
  });
});

describe("a pivot with an unknown field in its rows", () => {
  const COUNTRY = { field: "country" };
  const UNKNOWN = { field: "gone" };

  function setupPivot(rows: PivotModel["rows"]) {
    return createTable({
      label: "Sales",
      rows: SALES,
      columns: COLUMNS,
      pivotActive: true,
      pivotModel: {
        rows,
        columns: [],
        values: [{ field: "amount", aggFunc: "sum" }],
      },
    }).table;
  }

  it.each([
    { place: "before a known one", rows: [UNKNOWN, COUNTRY] },
    { place: "after a known one", rows: [COUNTRY, UNKNOWN] },
  ])("has no level for the field $place", ({ rows }) => {
    const table = setupPivot(rows);
    const tree = table.selectors.rowTree();

    expect(topKeys(table).sort()).toEqual(["JP", "PH"]);
    expect(table.api.getRowGroupingModel()).toEqual(["country"]);
    // The countries are the only level, so none of them can open.
    expect(tree.isNested).toBe(false);
    expect(tree.maxDepth).toBe(0);
    expect(table.selectors.visibleRowIds()).toEqual(
      setupPivot([COUNTRY]).selectors.visibleRowIds(),
    );
  });
});
