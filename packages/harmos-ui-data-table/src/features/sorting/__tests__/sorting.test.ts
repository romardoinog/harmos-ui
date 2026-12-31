import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type ColumnType, type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type SortModel } from "../types";

function setup(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...props,
  });
}

const ROWS = [
  { id: 1, team: "b", score: 1 },
  { id: 2, team: "a", score: 3 },
  { id: 3, team: "b", score: 4 },
  { id: 4, team: "a", score: 2 },
];

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "team" },
  { field: "score", type: "number" },
];

const GIVEN_ORDER = [1, 2, 3, 4];
const SCORE_ASC = [1, 4, 2, 3];

const TYPED_CASES: ReadonlyArray<{
  type: ColumnType;
  values: ReadonlyArray<unknown>;
  ascending: ReadonlyArray<number>;
  descending: ReadonlyArray<number>;
}> = [
  {
    type: "number",
    values: [10, null, 2, 100],
    ascending: [2, 3, 1, 4],
    descending: [4, 1, 3, 2],
  },
  {
    type: "string",
    values: ["pear", null, "apple", "mango"],
    ascending: [2, 3, 4, 1],
    descending: [1, 4, 3, 2],
  },
  {
    type: "date",
    values: [
      new Date(2024, 2, 1),
      null,
      new Date(2023, 11, 31),
      new Date(2025, 0, 15),
    ],
    ascending: [2, 3, 1, 4],
    descending: [4, 1, 3, 2],
  },
  {
    type: "boolean",
    values: [true, null, false],
    ascending: [2, 3, 1],
    descending: [1, 3, 2],
  },
];

function valueRows(values: ReadonlyArray<unknown>) {
  return values.map((value, index) => ({ id: index + 1, value }));
}

describe("sorting", () => {
  it.each(TYPED_CASES)(
    "sorts a $type column by value, with empty cells first only when ascending",
    ({ type, values, ascending, descending }) => {
      const { table } = setup({
        rows: valueRows(values),
        columns: [{ field: "value", type }],
      });

      table.api.setSortModel([{ field: "value", sort: "asc" }]);
      expect(table.api.getSortedRowIds()).toEqual(ascending);

      table.api.setSortModel([{ field: "value", sort: "desc" }]);
      expect(table.api.getSortedRowIds()).toEqual(descending);
    },
  );

  it("sorts by the result of valueGetter", () => {
    const { table } = setup({
      columns: [
        {
          field: "score",
          type: "number",
          valueGetter: (value) => -Number(value),
        },
      ],
    });

    table.api.sortColumn("score", "asc");

    expect(table.api.getSortedRowIds()).toEqual([3, 2, 4, 1]);
  });

  it("goes ascending, descending, then back to the order of the app", () => {
    const { table } = setup();

    table.api.sortColumn("score");
    expect(table.api.getSortModel()).toEqual([{ field: "score", sort: "asc" }]);
    expect(table.api.getSortedRowIds()).toEqual(SCORE_ASC);

    table.api.sortColumn("score");
    expect(table.api.getSortModel()).toEqual([
      { field: "score", sort: "desc" },
    ]);

    table.api.sortColumn("score");
    expect(table.api.getSortModel()).toEqual([]);
    expect(table.api.getSortedRowIds()).toEqual(GIVEN_ORDER);
  });

  it.each<{ source: string; props: Partial<DataTableProps> }>([
    { source: "the table", props: { sortingOrder: ["desc", "asc"] } },
    {
      source: "the column, over the table",
      props: {
        sortingOrder: ["asc", null],
        columns: [
          { field: "score", type: "number", sortingOrder: ["desc", "asc"] },
        ],
      },
    },
  ])(
    "takes the next direction from the sortingOrder of $source",
    ({ props }) => {
      const { table } = setup(props);
      const directions: Array<string | undefined> = [];

      for (let click = 0; click < 3; click++) {
        table.api.sortColumn("score");
        directions.push(table.api.getSortModel()[0]?.sort);
      }

      expect(directions).toEqual(["desc", "asc", "desc"]);
    },
  );

  it("replaces the sort, or adds to it when multiple sorting is allowed", () => {
    const { table } = setup();

    table.api.sortColumn("team", "asc");
    table.api.sortColumn("score", "desc", true);
    expect(table.api.getSortedRowIds()).toEqual([2, 4, 3, 1]);

    table.api.sortColumn("team", null, true);
    expect(table.api.getSortModel()).toEqual([
      { field: "score", sort: "desc" },
    ]);

    table.api.sortColumn("team", "asc");
    expect(table.api.getSortModel()).toEqual([{ field: "team", sort: "asc" }]);
  });

  it("lets the first item of the model count most", () => {
    const { table } = setup();

    table.api.setSortModel([
      { field: "score", sort: "desc" },
      { field: "team", sort: "asc" },
    ]);
    expect(table.api.getSortedRowIds()).toEqual([3, 2, 4, 1]);

    table.api.setSortModel([
      { field: "team", sort: "asc" },
      { field: "score", sort: "desc" },
    ]);
    expect(table.api.getSortedRowIds()).toEqual([2, 4, 3, 1]);
  });

  it("turns a sortComparator around for descending and gives it the cells", () => {
    const fields = new Set<string>();
    const { table } = setup({
      rows: valueRows(["ccc", "a", "bb"]),
      columns: [
        {
          field: "value",
          sortComparator: (a, b, aCell, bCell) => {
            fields.add(aCell.field).add(bCell.field);
            return String(a).length - String(b).length;
          },
        },
      ],
    });

    table.api.sortColumn("value", "asc");
    expect(table.api.getSortedRowIds()).toEqual([2, 3, 1]);

    table.api.sortColumn("value", "desc");
    expect(table.api.getSortedRowIds()).toEqual([1, 3, 2]);
    expect([...fields]).toEqual(["value"]);
  });

  it("uses a getSortComparator result as it is, over sortComparator", () => {
    const { table } = setup({
      rows: valueRows([3, null, 1, 2]),
      columns: [
        {
          field: "value",
          type: "number",
          sortComparator: () => 0,
          getSortComparator: (direction) => (a, b) => {
            if (a == null) return b == null ? 0 : 1;
            if (b == null) return -1;
            const difference = Number(a) - Number(b);
            return direction === "asc" ? difference : -difference;
          },
        },
      ],
    });

    table.api.sortColumn("value", "asc");
    expect(table.api.getSortedRowIds()).toEqual([3, 4, 1, 2]);

    table.api.sortColumn("value", "desc");
    expect(table.api.getSortedRowIds()).toEqual([1, 4, 3, 2]);
  });

  it.each<{ option: string; props: Partial<DataTableProps> }>([
    {
      option: "sortable: false",
      props: {
        columns: [{ field: "score", type: "number", sortable: false }],
      },
    },
    { option: "disableColumnSorting", props: { disableColumnSorting: true } },
  ])("still sorts from the API with $option", ({ props }) => {
    const { table } = setup(props);

    table.api.sortColumn("score", "asc");

    expect(table.api.getSortedRowIds()).toEqual(SCORE_ASC);
  });

  it("keeps and reports the model but not the order with server sorting", () => {
    const onSortModelChange = vi.fn();
    const { table } = setup({ sortingMode: "server", onSortModelChange });
    const model: SortModel = [{ field: "score", sort: "asc" }];

    table.api.setSortModel(model);

    expect(table.api.getSortModel()).toEqual(model);
    expect(onSortModelChange).toHaveBeenCalledWith(model);
    expect(table.api.getSortedRowIds()).toEqual(GIVEN_ORDER);
  });

  it("reports a change to the callback and to sortModelChange", () => {
    const onSortModelChange = vi.fn();
    const { table } = setup({ onSortModelChange });
    const published: Array<SortModel> = [];
    table.events.subscribe("sortModelChange", (model) => {
      published.push(model);
    });

    table.api.sortColumn("score", "desc");

    const expected = [{ field: "score", sort: "desc" }];
    expect(onSortModelChange).toHaveBeenCalledTimes(1);
    expect(onSortModelChange).toHaveBeenCalledWith(expected);
    expect(published).toEqual([expected]);
  });

  it("changes a controlled sort only through the sortModel prop", () => {
    const onSortModelChange = vi.fn();
    const props: DataTableProps = {
      label: "People",
      rows: ROWS,
      columns: COLUMNS,
      sortModel: [],
      onSortModelChange,
    };
    const { table, updateProps } = createTable(props);
    const model: SortModel = [{ field: "score", sort: "asc" }];

    table.api.setSortModel(model);
    expect(onSortModelChange).toHaveBeenCalledWith(model);
    expect(table.api.getSortModel()).toEqual([]);
    expect(table.api.getSortedRowIds()).toEqual(GIVEN_ORDER);

    updateProps({ ...props, sortModel: model });
    expect(table.api.getSortedRowIds()).toEqual(SCORE_ASC);
  });

  it("sorts from initialState and sorts new rows again", () => {
    const props: DataTableProps = {
      label: "People",
      rows: ROWS,
      columns: COLUMNS,
      initialState: {
        sorting: { sortModel: [{ field: "score", sort: "asc" }] },
      },
    };
    const { table, updateProps } = createTable(props);
    expect(table.api.getSortedRowIds()).toEqual(SCORE_ASC);

    updateProps({
      ...props,
      rows: [...ROWS, { id: 5, team: "c", score: 0 }],
    });
    expect(table.api.getSortedRowIds()).toEqual([5, ...SCORE_ASC]);
  });

  it("returns the ids of rows that a filter hides too", () => {
    const { table } = setup();

    table.api.setFilterModel({
      items: [{ field: "team", operator: "equals", value: "a" }],
    });
    table.api.sortColumn("score", "asc");

    expect(table.api.getSortedRowIds()).toEqual(SCORE_ASC);
  });
});
