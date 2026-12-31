import { describe, expect, it } from "vitest";

import { type ApiTable } from "../types/api.types";
import { type DataTableDoc } from "../types/docs.types";
import { getDataTableApi } from "./getDataTableApi";

const PAGE: DataTableDoc = {
  slug: "a-feature",
  title: "A feature",
  group: "Editing",
  order: 1,
  summary: "",
  api: ["DataTable"],
  examples: [],
};

function getTable(tables: ReadonlyArray<ApiTable>, id: string): ApiTable {
  const table = tables.find((item) => item.id === id);
  if (table == null) throw new Error(`There is no table "${id}".`);
  return table;
}

function getNames({ members }: ApiTable): Array<string> {
  return members.map(({ name }) => name);
}

describe("the tables of a feature page", () => {
  const { tables, propPages } = getDataTableApi({
    ...PAGE,
    props: ["sortingMode", "sortModel"],
    columnOptions: ["sortable"],
    methods: ["history"],
    types: ["SortItem", "LogicOperator", "NoSuchType"],
  });

  it("are one per kind of listed name and one per listed type that exists", () => {
    expect(tables.map(({ id }) => id)).toEqual([
      "api-props",
      "api-column-options",
      "api-methods",
      "api-SortItem",
      "api-LogicOperator",
    ]);
  });

  it("have only the names of the page, and link to no other page", () => {
    expect(getNames(getTable(tables, "api-props"))).toEqual([
      "sortingMode",
      "sortModel",
    ]);
    expect(getNames(getTable(tables, "api-column-options"))).toEqual([
      "sortable",
    ]);
    expect(tables.every(({ pages }) => pages == null)).toBe(true);
    expect(propPages).toBeNull();
  });

  it("show the methods of a group for the name of the group", () => {
    const names = getNames(getTable(tables, "api-methods"));

    expect(names).toContain("history.undo");
    expect(names.every((name) => name.startsWith("history."))).toBe(true);
  });

  it("show the members of an object type, and the code of another type", () => {
    const object = getTable(tables, "api-SortItem");
    const union = getTable(tables, "api-LogicOperator");

    expect(object.title).toBe("SortItem");
    expect(object.code).toBeNull();
    expect(getNames(object)).toContain("field");
    expect(union.members).toEqual([]);
    expect(union.code).toContain("type LogicOperator =");
  });

  it("are none for a page that lists no name", () => {
    expect(getDataTableApi(PAGE).tables).toEqual([]);
  });
});

describe("the tables of the page with all names", () => {
  const { tables, propPages } = getDataTableApi({
    ...PAGE,
    slug: "reference",
  });

  it("are the column options, the methods and the events", () => {
    expect(tables.map(({ id }) => id)).toEqual([
      "api-column-options",
      "api-methods",
      "api-events",
    ]);
    expect(getTable(tables, "api-events").title).toBe("Events");
  });

  it.each([
    ["api-column-options", "align", "field"],
    ["api-events", "cellBlur", "cellClick"],
    ["api-methods", "history.add", "history.undo"],
  ])("sort the names of %s", (id, first, second) => {
    const names = getNames(getTable(tables, id));

    expect(names).toContain(first);
    expect(names.indexOf(first)).toBeLessThan(names.indexOf(second));
  });

  it("link a name to the page that explains it", () => {
    expect(propPages?.get("onRowClick")?.slug).toBe("control");
    expect(
      getTable(tables, "api-methods").pages?.get("history.add")?.slug,
    ).toBe("undo-redo");
  });

  it("link an event to the page of its callback, if a page has one", () => {
    const { pages } = getTable(tables, "api-events");

    expect(pages?.get("rowClick")?.slug).toBe("control");
    expect(pages?.has("cellBlur")).toBe(false);
  });
});
