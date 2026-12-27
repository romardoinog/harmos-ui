import { describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type FilterItem, type FilterModel } from "../types";

type Person = [string, string, number, string, boolean, Date];

const PEOPLE: ReadonlyArray<Person> = [
  ["alice", "manila", 0, "admin", true, new Date(2024, 0, 10)],
  ["bob", "cebu", 10, "editor", false, new Date(2024, 2, 15)],
  ["carol", "davao", 25, "viewer", true, new Date(2025, 5, 1)],
  ["dan", "iloilo", 100, "editor", false, new Date(2023, 11, 31)],
];

const ROWS = PEOPLE.map(([name, city, age, role, active, joined], index) => ({
  id: index + 1,
  name,
  city,
  age,
  role,
  active,
  joined,
}));

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "city" },
  { field: "age", type: "number" },
  {
    field: "role",
    type: "singleSelect",
    valueOptions: ["admin", "editor", "viewer"],
  },
  { field: "active", type: "boolean" },
  { field: "joined", type: "date" },
];

const ALL_IDS = [1, 2, 3, 4];
const DAY = new Date(2024, 2, 15);
const CITY_IL: FilterItem = {
  id: "city",
  field: "city",
  operator: "contains",
  value: "il",
};
const OVER_TEN: FilterItem = {
  id: "age",
  field: "age",
  operator: ">",
  value: 10,
};

function setup(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "People",
    rows: ROWS,
    columns: COLUMNS,
    ...props,
  });
}

/** The ids that pass the filter, in the order of their numbers. */
function passing(table: Table) {
  const ids = table.selectors.filteredRowIds();
  return [...(ids ?? table.api.getAllRowIds())].sort(
    (a, b) => Number(a) - Number(b),
  );
}

function apply(table: Table, ...items: Array<FilterItem>) {
  table.api.setFilterModel({ items });
  return passing(table);
}

function quick(table: Table, values: ReadonlyArray<string>) {
  table.api.setQuickFilterValues(values);
  return passing(table);
}

describe("column filters", () => {
  it.each<[string, string, unknown, Array<number>]>([
    ["city", "contains", "il", [1, 4]],
    ["city", "doesNotContain", "il", [2, 3]],
    ["city", "equals", "cebu", [2]],
    ["city", "doesNotEqual", "cebu", [1, 3, 4]],
    ["city", "startsWith", "da", [3]],
    ["city", "endsWith", "lo", [4]],
    ["city", "isAnyOf", ["cebu", "davao"], [2, 3]],
    ["age", "=", 0, [1]],
    ["age", "!=", 10, [1, 3, 4]],
    ["age", ">", 10, [3, 4]],
    ["age", ">=", 10, [2, 3, 4]],
    ["age", "<", 10, [1]],
    ["age", "<=", 10, [1, 2]],
    ["age", "isAnyOf", [0, 25], [1, 3]],
    ["joined", "is", DAY, [2]],
    ["joined", "not", DAY, [1, 3, 4]],
    ["joined", "after", DAY, [3]],
    ["joined", "onOrAfter", DAY, [2, 3]],
    ["joined", "before", DAY, [1, 4]],
    ["joined", "onOrBefore", DAY, [1, 2, 4]],
    ["active", "is", true, [1, 3]],
    ["active", "is", false, [2, 4]],
    ["role", "is", "editor", [2, 4]],
    ["role", "not", "editor", [1, 3]],
    ["role", "isAnyOf", ["admin", "viewer"], [1, 3]],
  ])("keeps the rows where %s %s %s", (field, operator, value, expected) => {
    const { table } = setup();

    expect(apply(table, { field, operator, value })).toEqual(expected);
  });

  it.each(["string", "number", "date"] as const)(
    "finds empty and filled %s cells without a value",
    (type) => {
      const filled = { string: "a", number: 0, date: DAY }[type];
      const { table } = setup({
        rows: [{ id: 1, value: filled }, { id: 2, value: null }, { id: 3 }],
        columns: [{ field: "value", type }],
      });

      const run = (operator: string) =>
        apply(table, { field: "value", operator });

      expect(run("isEmpty")).toEqual([2, 3]);
      expect(run("isNotEmpty")).toEqual([1]);
    },
  );

  it.each([
    ["city", "contains"],
    ["age", "="],
    ["joined", "after"],
  ])("filters nothing while the %s rule %s has no value", (field, operator) => {
    const { table } = setup();
    table.api.setFilterModel({ items: [OVER_TEN] });

    expect(apply(table, { field, operator })).toEqual(ALL_IDS);
  });

  it("joins rules with and by default, and with or on request", () => {
    const { table } = setup();

    expect(apply(table, CITY_IL, OVER_TEN)).toEqual([4]);

    table.api.setFilterLogicOperator("or");
    expect(table.api.getFilterModel().logicOperator).toBe("or");
    expect(passing(table)).toEqual([1, 3, 4]);
  });

  it("adds, changes and deletes rules by their id", () => {
    const { table } = setup();

    table.api.upsertFilterItem(CITY_IL);
    table.api.upsertFilterItem({ ...CITY_IL, value: "ce" });
    expect(table.api.getFilterModel().items).toHaveLength(1);
    expect(passing(table)).toEqual([2]);

    table.api.upsertFilterItems([{ ...CITY_IL, value: "il" }, OVER_TEN]);
    expect(table.api.getFilterModel().items).toHaveLength(2);
    expect(passing(table)).toEqual([4]);

    table.api.deleteFilterItem(CITY_IL);
    expect(table.api.getFilterModel().items).toEqual([OVER_TEN]);
    expect(passing(table)).toEqual([3, 4]);
  });

  it("holds one rule with disableMultipleColumnsFiltering", () => {
    const { table } = setup({ disableMultipleColumnsFiltering: true });

    table.api.upsertFilterItem(CITY_IL);
    table.api.upsertFilterItem(OVER_TEN);

    expect(table.api.getFilterModel().items).toHaveLength(1);
  });

  it("uses the operators of the column, and skips a rule that returns null", () => {
    const { table } = setup({
      columns: [
        {
          field: "age",
          type: "number",
          filterOperators: [
            {
              value: "multipleOf",
              getApplyFilterFn: (item) => {
                const divisor = item.value;
                if (typeof divisor !== "number") return null;
                return (value) => Number(value) % divisor === 0;
              },
            },
          ],
        },
      ],
    });

    const rule = { field: "age", operator: "multipleOf" };
    expect(apply(table, { ...rule, value: 25 })).toEqual([1, 3, 4]);
    expect(apply(table, rule)).toEqual(ALL_IDS);
  });

  it("compares the value of valueGetter, not the text of valueFormatter", () => {
    const { table } = setup({
      columns: [
        {
          field: "age",
          type: "number",
          valueGetter: (value) => Number(value) * 2,
          valueFormatter: (value) => `${String(value)} years`,
        },
      ],
    });

    const rule = { field: "age", operator: "=", value: 50 };
    expect(apply(table, rule)).toEqual([3]);
  });

  it("still filters a column that a person cannot filter", () => {
    const { table } = setup({
      columns: [{ field: "city", filterable: false }],
      initialState: { filter: { filterModel: { items: [CITY_IL] } } },
    });

    expect(passing(table)).toEqual([1, 4]);
  });

  it.each([
    [true, [1]],
    [false, []],
  ])("matches accents when ignoreDiacritics is %s", (ignore, expected) => {
    const { table } = setup({
      rows: [
        { id: 1, name: "José" },
        { id: 2, name: "Ana" },
      ],
      columns: [{ field: "name" }],
      ignoreDiacritics: ignore,
    });

    expect(
      apply(table, { field: "name", operator: "contains", value: "jose" }),
    ).toEqual(expected);

    table.api.setFilterModel({ items: [] });
    expect(quick(table, ["jose"])).toEqual(expected);
  });
});

describe("filter model", () => {
  it("reports a change to the callback and to filterModelChange", () => {
    const onFilterModelChange = vi.fn();
    const { table } = setup({ onFilterModelChange });
    const published: Array<FilterModel> = [];
    table.events.subscribe("filterModelChange", (model) => {
      published.push(model);
    });

    table.api.setFilterModel({ items: [OVER_TEN] });

    expect(onFilterModelChange).toHaveBeenCalledTimes(1);
    expect(onFilterModelChange).toHaveBeenCalledWith({ items: [OVER_TEN] });
    expect(published).toEqual([{ items: [OVER_TEN] }]);
  });

  it("changes a controlled filter only through the filterModel prop", () => {
    const onFilterModelChange = vi.fn();
    const props: DataTableProps = {
      label: "People",
      rows: ROWS,
      columns: COLUMNS,
      filterModel: { items: [] },
      onFilterModelChange,
    };
    const { table, updateProps } = createTable(props);

    table.api.setFilterModel({ items: [OVER_TEN] });
    expect(onFilterModelChange).toHaveBeenCalledWith({ items: [OVER_TEN] });
    expect(passing(table)).toEqual(ALL_IDS);

    updateProps({ ...props, filterModel: { items: [OVER_TEN] } });
    expect(passing(table)).toEqual([3, 4]);
  });

  it("returns the result of another model without using it", () => {
    const { table } = setup();

    const result = table.api.getFilterState({ items: [OVER_TEN] });

    expect([...(result ?? [])].sort()).toEqual([3, 4]);
    expect(table.api.getFilterModel().items).toEqual([]);
    expect(passing(table)).toEqual(ALL_IDS);
  });

  it("keeps the model but hides no row with server filtering", () => {
    const { table } = setup({ filterMode: "server" });

    table.api.setFilterModel({
      items: [OVER_TEN],
      quickFilterValues: ["bob"],
    });

    expect(table.api.getFilterModel().items).toEqual([OVER_TEN]);
    expect(passing(table)).toEqual(ALL_IDS);
  });

  it("opens the filter panel with a rule for the column, and closes it", () => {
    const { table } = setup();

    table.api.showFilterPanel("age");
    expect(table.api.getState().openPanel).toBe("filters");
    expect(table.api.getFilterModel().items.map((item) => item.field)).toEqual([
      "age",
    ]);

    table.api.hideFilterPanel();
    expect(table.api.getState().openPanel).toBeNull();
  });
});

describe("quick filter", () => {
  it("needs every word, each in any column, unless the operator is or", () => {
    const { table } = setup();

    expect(quick(table, ["bob", "cebu"])).toEqual([2]);
    expect(quick(table, ["bob", "manila"])).toEqual([]);

    table.api.setFilterModel({
      items: [],
      quickFilterValues: ["bob", "manila"],
      quickFilterLogicOperator: "or",
    });
    expect(passing(table)).toEqual([1, 2]);
  });

  it.each<[string, string, Array<number>]>([
    ["a part of a text", "li", [1]],
    ["a whole number only", "10", [2]],
    ["a part of a select value", "edit", [2, 4]],
    ["no boolean cell", "true", []],
  ])("matches %s for %s", (_rule, word, expected) => {
    const { table } = setup();

    expect(quick(table, [word])).toEqual(expected);
  });

  it("searches the shown text of valueFormatter", () => {
    const { table } = setup({
      columns: [
        {
          field: "city",
          valueFormatter: (value) => `city of ${String(value)}`,
        },
      ],
    });

    expect(quick(table, ["of cebu"])).toEqual([2]);
  });

  it("lets a column supply its own check, or leave the search", () => {
    const { table } = setup({
      columns: [
        { field: "name", getApplyQuickFilterFn: () => null },
        {
          field: "active",
          type: "boolean",
          getApplyQuickFilterFn: (word) => (value) =>
            word === "yes" && value === true,
        },
      ],
    });

    expect(quick(table, ["yes"])).toEqual([1, 3]);
    expect(quick(table, ["bob"])).toEqual([]);
  });

  it("leaves hidden columns out unless the model asks for them", () => {
    const { table } = setup({ columnVisibilityModel: { city: false } });

    expect(quick(table, ["cebu"])).toEqual([]);

    table.api.setFilterModel({
      items: [],
      quickFilterValues: ["cebu"],
      quickFilterExcludeHiddenColumns: false,
    });
    expect(passing(table)).toEqual([2]);
  });

  it("works with column filters, also when they are disabled for a person", () => {
    const { table } = setup({ disableColumnFilter: true });
    table.api.setFilterModel({ items: [OVER_TEN] });

    expect(quick(table, ["editor"])).toEqual([4]);
    expect(table.api.getFilterModel().items).toEqual([OVER_TEN]);
  });
});
