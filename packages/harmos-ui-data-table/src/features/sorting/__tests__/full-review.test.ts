import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { getGroupingField } from "../../../core/fields";
import { type Table } from "../../../core/table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { GROUPING_FIELD } from "../../tree/types";
import { type SortDirection, type SortModel } from "../types";

describe("a sort by a text column with equal values", () => {
  const ROWS = [
    { id: 1, name: "b" },
    { id: 2, name: "a" },
    { id: 3, name: "b" },
    { id: 4, name: "a" },
    { id: 5, name: "b" },
    { id: 6, name: "a" },
  ];
  const COLUMNS: ReadonlyArray<DataTableColumn> = [{ field: "name" }];

  const createSorted = (rows: ReadonlyArray<object>, sort: SortDirection) =>
    createTable({
      label: "Names",
      rows,
      columns: COLUMNS,
      initialState: { sorting: { sortModel: [{ field: "name", sort }] } },
    });

  /** Returns the order of a new table with the same rows in the same order of the app. */
  const orderOfNewTable = (table: Table, sort: SortDirection) =>
    createSorted(
      [...table.api.getRowModels().values()],
      sort,
    ).table.api.getSortedRowIds();

  it.each<{
    change: string;
    run: (controller: ReturnType<typeof createSorted>) => unknown;
    sort?: SortDirection;
    order: ReadonlyArray<number>;
  }>([
    {
      change: "an edit",
      run: ({ table }) => table.api.saveCellValues(3, { name: "a" }),
      order: [2, 3, 4, 6, 1, 5],
    },
    {
      change: "an insert at the end",
      run: ({ table }) => {
        const added = { id: 7, name: "a" };
        table.api.updateRows([added]);
      },
      order: [2, 4, 6, 7, 1, 3, 5],
    },
    {
      change: "an insert at the start",
      run: ({ table }) => table.api.setRows([{ id: 7, name: "a" }, ...ROWS]),
      order: [7, 2, 4, 6, 1, 3, 5],
    },
    {
      change: "a delete",
      run: ({ table }) => {
        const removed = { id: 4, _action: "delete" as const };
        table.api.updateRows([removed]);
      },
      order: [2, 6, 1, 3, 5],
    },
    {
      change: "a reversed direction",
      run: ({ table }) =>
        table.api.setSortModel([{ field: "name", sort: "desc" }]),
      sort: "desc",
      order: [1, 3, 5, 2, 4, 6],
    },
  ])(
    "gives the order of a new table after $change",
    async ({ run, sort = "asc", order }) => {
      const controller = createSorted(ROWS, "asc");
      const { table } = controller;
      expect(table.api.getSortedRowIds()).toEqual([2, 4, 6, 1, 3, 5]);

      await run(controller);

      expect(table.api.getSortedRowIds()).toEqual(order);
      expect(table.api.getSortedRowIds()).toEqual(orderOfNewTable(table, sort));
    },
  );

  it("gives the order of a new table after each of several changes", async () => {
    const { table } = createSorted(ROWS, "asc");
    table.api.getSortedRowIds();

    await table.api.saveCellValues(1, { name: "a" });
    expect(table.api.getSortedRowIds()).toEqual([1, 2, 4, 6, 3, 5]);

    table.api.setSortModel([{ field: "name", sort: "desc" }]);
    expect(table.api.getSortedRowIds()).toEqual([3, 5, 1, 2, 4, 6]);

    await table.api.saveCellValues(4, { name: "b" });
    expect(table.api.getSortedRowIds()).toEqual([3, 4, 5, 1, 2, 6]);
    expect(table.api.getSortedRowIds()).toEqual(orderOfNewTable(table, "desc"));
  });
});

it.each([
  { name: "Infinity", value: Number.POSITIVE_INFINITY },
  { name: "-Infinity", value: Number.NEGATIVE_INFINITY },
])("sorts two cells with $name by the second rule", ({ value }) => {
  const { table } = createTable({
    label: "Scores",
    rows: [
      { id: 1, score: value, name: "b" },
      { id: 2, score: value, name: "a" },
    ],
    columns: [{ field: "score", type: "number" }, { field: "name" }],
    sortModel: [
      { field: "score", sort: "asc" },
      { field: "name", sort: "asc" },
    ],
  });

  expect(table.api.getSortedRowIds()).toEqual([2, 1]);
});

describe("a sort of groups", () => {
  /** Returns the first row of each group, in the order of the sort. */
  function firstRowsOfGroups(table: Table) {
    const ids: Array<unknown> = [];
    for (const id of table.api.getSortedRowIds()) {
      const node = table.api.getRowNode(id);
      if (node?.type === "group") ids.push(node.children?.[0]);
    }
    return ids;
  }

  const pivotBy = (field: string): Partial<DataTableProps> => ({
    pivotActive: true,
    pivotModel: {
      rows: [{ field }],
      columns: [],
      values: [{ field: "count", aggFunc: "sum" }],
    },
  });

  const COUNT: DataTableColumn = { field: "count", type: "number" };

  const setup = (
    column: DataTableColumn,
    values: ReadonlyArray<unknown>,
    props: Partial<DataTableProps>,
  ) =>
    createTable({
      label: "Groups",
      rows: values.map((value, index) => ({
        id: index + 1,
        [column.field]: value,
        count: 1,
      })),
      columns: [column, COUNT],
      ...props,
    }).table;

  const sortBy = (field: string): SortModel => [{ field, sort: "asc" }];

  const NAMES = new Map<unknown, string>([
    [2, "two"],
    [10, "ten"],
    [30, "thirty"],
  ]);

  // As texts, the names sort as ten, thirty, two.
  const AMOUNT: DataTableColumn = {
    field: "amount",
    type: "number",
    valueFormatter: (value) => NAMES.get(value) ?? "",
  };

  const GROUPED: Partial<DataTableProps> = { rowGroupingModel: ["amount"] };

  it.each<{ name: string; props: Partial<DataTableProps> }>([
    {
      name: "the grouped column",
      props: { ...GROUPED, sortModel: sortBy("amount") },
    },
    {
      name: "the column of the groups",
      props: { ...GROUPED, sortModel: sortBy(GROUPING_FIELD) },
    },
    {
      name: "the column of one level",
      props: {
        ...GROUPED,
        rowGroupingColumnMode: "multiple",
        sortModel: sortBy(getGroupingField("amount")),
      },
    },
    {
      name: "the rows of a pivot",
      props: { ...pivotBy("amount"), sortModel: sortBy(GROUPING_FIELD) },
    },
  ])("orders numbers by value and not by text in $name", ({ props }) => {
    const table = setup(AMOUNT, [10, 30, 2], props);

    expect(firstRowsOfGroups(table)).toEqual([3, 1, 2]);
  });

  it("orders the numbers of a groupingValueGetter by value", () => {
    const table = setup(
      {
        field: "amount",
        groupingValueGetter: (value) => Number.parseInt(String(value), 10),
      },
      ["10 kg", "30 kg", "2 kg"],
      { ...GROUPED, sortModel: sortBy("amount") },
    );

    expect(firstRowsOfGroups(table)).toEqual([3, 1, 2]);
  });

  const RANKS = ["low", "mid", "high"];

  it.each<{ name: string; props: Partial<DataTableProps> }>([
    {
      name: "in the grouped column",
      props: { rowGroupingModel: ["level"], sortModel: sortBy("level") },
    },
    {
      name: "in the column of the groups",
      props: { rowGroupingModel: ["level"], sortModel: sortBy(GROUPING_FIELD) },
    },
    {
      name: "in the rows of a pivot",
      props: { ...pivotBy("level"), sortModel: sortBy(GROUPING_FIELD) },
    },
  ])("uses the sortComparator of the grouped column $name", ({ props }) => {
    const table = setup(
      {
        field: "level",
        sortComparator: (a, b) =>
          RANKS.indexOf(String(a)) - RANKS.indexOf(String(b)),
      },
      ["high", "low", "mid"],
      props,
    );

    expect(firstRowsOfGroups(table)).toEqual([2, 3, 1]);
  });

  it("orders the dates of a pivot by time", () => {
    // The text of the latest date starts with the smallest number.
    const table = setup(
      { field: "day", type: "date" },
      [new Date(2026, 1, 1), new Date(2025, 9, 5), new Date(2025, 11, 31)],
      { ...pivotBy("day"), sortModel: sortBy(GROUPING_FIELD) },
    );

    expect(firstRowsOfGroups(table)).toEqual([2, 3, 1]);
  });
});

describe("two entries with disableMultipleColumnsSorting", () => {
  const MODEL: SortModel = [
    { field: "team", sort: "asc" },
    { field: "score", sort: "desc" },
  ];

  it.each<{ source: string; props: Partial<DataTableProps> }>([
    {
      source: "initialState",
      props: { initialState: { sorting: { sortModel: MODEL } } },
    },
    { source: "the sortModel prop", props: { sortModel: MODEL } },
  ])("keeps only the first entry of $source", ({ props }) => {
    const { table } = createTable({
      label: "Players",
      rows: [
        { id: 1, team: "b", score: 1 },
        { id: 2, team: "a", score: 2 },
        { id: 3, team: "a", score: 3 },
      ],
      columns: [{ field: "team" }, { field: "score", type: "number" }],
      disableMultipleColumnsSorting: true,
      ...props,
    });

    expect(table.api.getSortModel()).toEqual([{ field: "team", sort: "asc" }]);
    // The second entry would put row 3 before row 2.
    expect(table.api.getSortedRowIds()).toEqual([2, 3, 1]);
  });
});
