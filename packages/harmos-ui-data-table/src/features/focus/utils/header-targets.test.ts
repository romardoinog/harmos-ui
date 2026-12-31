import { describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import {
  getDrawnTitle,
  getHeaderNeighbour,
  getHeaderTargets,
} from "./header-targets";

/** `note` has no group. `city` stands under two titles, and `role` under one. */
const GROUPS: DataTableProps["columnGroupingModel"] = [
  { groupId: "person", children: [{ field: "first" }, { field: "last" }] },
  {
    groupId: "work",
    children: [
      { groupId: "place", children: [{ field: "city" }] },
      { field: "role" },
    ],
  },
];

function setup(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "People",
    columns: [
      { field: "first" },
      { field: "last" },
      { field: "note" },
      { field: "city" },
      { field: "role" },
    ],
    rows: [{ id: 1 }],
    columnGroupingModel: GROUPS,
    ...props,
  }).table;
}

const title = (field: string) => ({ kind: "header", field }) as const;
const filter = (field: string) => ({ kind: "headerFilter", field }) as const;
const group = (level: number, field: string) =>
  ({ kind: "columnGroup", level, field }) as const;

const FIELDS = ["first", "last", "note", "city", "role"];

describe("the titles for the Tab key", () => {
  it("come level by level, with each group once", () => {
    const table = setup({ headerFilters: true });

    expect(getHeaderTargets(table)).toEqual([
      group(0, "first"),
      group(0, "city"),
      group(1, "city"),
      ...FIELDS.map(title),
      ...FIELDS.map(filter),
    ]);
  });

  it("leave a hidden column out, and name its group by the next one", () => {
    const table = setup({
      initialState: { columns: { columnVisibilityModel: { first: false } } },
    });

    expect(getHeaderTargets(table)).toEqual([
      group(0, "last"),
      group(0, "city"),
      group(1, "city"),
      ...["last", "note", "city", "role"].map(title),
    ]);
  });

  it("are empty in the list view", () => {
    expect(getHeaderTargets(setup({ listView: true }))).toEqual([]);
  });
});

describe("a group whose columns do not stand side by side", () => {
  it("has one title per part with another column between them", () => {
    const table = setup({
      initialState: { columns: { orderedFields: ["first", "note"] } },
    });

    expect(getDrawnTitle(table, group(0, "last"))).toEqual(group(0, "last"));
    expect(getDrawnTitle(table, group(0, "first"))).toEqual(group(0, "first"));
  });

  it("has one title per part with one of them pinned", () => {
    const table = setup({
      initialState: { pinnedColumns: { start: ["first"] } },
    });

    expect(getDrawnTitle(table, group(0, "last"))).toEqual(group(0, "last"));
    expect(getHeaderNeighbour(table, group(0, "first"), 1)).toEqual(
      group(0, "last"),
    );
    expect(getHeaderNeighbour(table, group(0, "last"), -1)).toEqual(
      group(0, "first"),
    );
  });

  it("has one title again after the columns move together", () => {
    const table = setup({
      initialState: { columns: { orderedFields: ["first", "note"] } },
    });

    table.api.setColumnIndex("last", 0);

    expect(getDrawnTitle(table, group(0, "first"))).toEqual(group(0, "last"));
  });
});
