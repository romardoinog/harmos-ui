import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { type FilterModel } from "../types";

const PLAYERS = [
  { id: 1, team: "Red", name: "Ann", age: 12 },
  { id: 2, team: "Blue", name: "Ben", age: 40 },
  { id: 3, team: "Red", name: "Cid", age: 50 },
];

function setup(props: Partial<DataTableProps>) {
  return createTable({
    label: "Players",
    rows: PLAYERS,
    columns: [
      { field: "team" },
      { field: "name" },
      { field: "age", type: "number" },
    ],
    ...props,
  }).table;
}

/** Returns the rows of the app that pass, without the groups, in the order of their ids. */
function passing(table: Table) {
  const ids = table.selectors.filteredRowIds() ?? table.api.getAllRowIds();
  return [...ids].filter((id) => typeof id === "number").sort((a, b) => a - b);
}

function search(table: Table, word: string) {
  table.api.setFilterModel({ items: [], quickFilterValues: [word] });
  return passing(table);
}

const hide = (field: string): Partial<DataTableProps> => ({
  initialState: { columns: { columnVisibilityModel: { [field]: false } } },
});

const MODES = [{ mode: "single" }, { mode: "multiple" }] as const;

describe("the search box in a table with groups", () => {
  it.each(MODES)(
    "finds rows by the name of their group with a hidden column in $mode mode",
    ({ mode }) => {
      const table = setup({
        ...hide("team"),
        rowGroupingModel: ["team"],
        rowGroupingColumnMode: mode,
      });

      expect(search(table, "red")).toEqual([1, 3]);
      expect(search(table, "blue")).toEqual([2]);
      expect(search(table, "green")).toEqual([]);
    },
  );

  it.each(MODES)(
    "finds rows by the name from a groupingValueGetter in $mode mode",
    ({ mode }) => {
      const table = setup({
        columns: [
          { field: "name" },
          {
            field: "age",
            type: "number",
            groupingValueGetter: (value) =>
              Number(value) < 18 ? "Junior" : "Senior",
          },
        ],
        rowGroupingModel: ["age"],
        rowGroupingColumnMode: mode,
      });

      expect(search(table, "junior")).toEqual([1]);
      expect(search(table, "senior")).toEqual([2, 3]);
    },
  );

  it.each(MODES)(
    "finds nothing by the name if the column leaves the search in $mode mode",
    ({ mode }) => {
      const table = setup({
        ...hide("team"),
        columns: [
          { field: "team", getApplyQuickFilterFn: () => null },
          { field: "name" },
        ],
        rowGroupingModel: ["team"],
        rowGroupingColumnMode: mode,
      });

      expect(search(table, "red")).toEqual([]);
      expect(search(table, "ann")).toEqual([1]);
    },
  );
});

it("finds the rows of a tree by the names in their paths", () => {
  const table = setup({
    rows: [
      { id: 1, path: ["Asia", "Manila"], code: "m" },
      { id: 2, path: ["Asia", "Cebu"], code: "c" },
      { id: 3, path: ["Europe", "Paris"], code: "p" },
    ],
    columns: [{ field: "code" }],
    treeData: true,
    getTreeDataPath: (row) => {
      const path: unknown = Reflect.get(row, "path");
      return Array.isArray(path) ? path.map(String) : [];
    },
  });

  expect(search(table, "asia")).toEqual([1, 2]);
  expect(search(table, "paris")).toEqual([3]);
});

it("finds the rows of a pivot by their shown text", () => {
  const table = setup({
    rows: [
      { id: 1, status: "o", amount: 1 },
      { id: 2, status: "c", amount: 2 },
      { id: 3, status: "o", amount: 3 },
    ],
    columns: [
      {
        field: "status",
        type: "singleSelect",
        valueOptions: [
          { value: "o", label: "Open" },
          { value: "c", label: "Closed" },
        ],
      },
      { field: "amount", type: "number" },
    ],
    pivotActive: true,
    pivotModel: {
      rows: [{ field: "status" }],
      columns: [],
      values: [{ field: "amount", aggFunc: "sum" }],
    },
  });
  const shownKeys = () =>
    table.selectors
      .visibleRowIds()
      .map((id) => table.api.getRowNode(id))
      .filter((node) => node?.type === "group")
      .map((node) => node?.groupingKey);
  expect(shownKeys().sort()).toEqual(["Closed", "Open"]);

  table.api.setQuickFilterValues(["open"]);
  expect(shownKeys()).toEqual(["Open"]);

  table.api.setQuickFilterValues(["nothing"]);
  expect(shownKeys()).toEqual([]);
});

describe("cells with a value that is not valid", () => {
  it.each([
    { type: "number", name: "NaN", valid: 0, invalid: Number.NaN },
    {
      type: "date",
      name: "an invalid Date",
      valid: new Date(2026, 0, 5),
      invalid: new Date(Number.NaN),
    },
  ] as const)(
    "counts $name in a $type column as empty",
    ({ type, valid, invalid }) => {
      const table = setup({
        rows: [
          { id: 1, value: valid },
          { id: 2, value: invalid },
        ],
        columns: [{ field: "value", type }],
      });
      const filter = (operator: string) => {
        table.api.setFilterModel({ items: [{ field: "value", operator }] });
        return passing(table);
      };

      expect(filter("isEmpty")).toEqual([2]);
      expect(filter("isNotEmpty")).toEqual([1]);
    },
  );
});

describe("two rules with disableMultipleColumnsFiltering", () => {
  const FIRST = { id: 1, field: "team", operator: "equals", value: "Red" };
  const SECOND = { id: 2, field: "name", operator: "equals", value: "Ann" };
  const MODEL: FilterModel = { items: [FIRST, SECOND] };

  it.each<{ source: string; props: Partial<DataTableProps> }>([
    {
      source: "initialState",
      props: { initialState: { filter: { filterModel: MODEL } } },
    },
    { source: "the filterModel prop", props: { filterModel: MODEL } },
  ])("keeps only the first rule of $source", ({ props }) => {
    const table = setup({ ...props, disableMultipleColumnsFiltering: true });

    const model = table.api.getFilterModel();

    expect(model.items).toEqual([FIRST]);
    expect(table.api.getFilterModel()).toBe(model);
    expect(passing(table)).toEqual([1, 3]);
  });
});
