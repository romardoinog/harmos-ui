import { afterEach, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type Table } from "../../../core/table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";
import { getCellKeyTarget, getHeaderKeyTarget } from "./get-arrow-target";

type Mods = { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean };

const cleanUps: Array<() => void> = [];

afterEach(() => {
  for (const cleanUp of cleanUps.splice(0)) cleanUp();
});

const makeRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    first: `first ${index + 1}`,
  }));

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

const PINNED: Partial<DataTableProps> = {
  pinnedRows: { top: [{ id: "top" }], bottom: [{ id: "bottom" }] },
};

function setup(props: Partial<DataTableProps> = {}, dir = "ltr"): Table {
  const { table, start } = createTable({
    label: "People",
    columns: [
      { field: "first" },
      { field: "last" },
      { field: "note" },
      { field: "city" },
      { field: "role" },
    ],
    rows: makeRows(3),
    ...props,
  });
  const root = document.createElement("div");
  root.style.direction = dir;
  document.body.append(root);
  table.elements.root = root;
  const stop = start();
  cleanUps.push(() => {
    stop();
    root.remove();
  });
  return table;
}

const toKey = (key: string, mods: Mods = {}) => ({
  key,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  ...mods,
});

const cell = (id: RowId, field: string) =>
  ({ kind: "cell", id, field }) as const;
const title = (field: string) => ({ kind: "header", field }) as const;
const filter = (field: string) => ({ kind: "headerFilter", field }) as const;
const group = (level: number, field: string) =>
  ({ kind: "columnGroup", level, field }) as const;

describe("a key in a cell", () => {
  it.each([
    { key: "Home", to: "first" },
    { key: "End", to: "role" },
  ])("$key keeps its meaning in a right-to-left page", ({ key, to }) => {
    const table = setup({}, "rtl");

    expect(getCellKeyTarget(table, cell(2, "note"), toKey(key))).toEqual(
      cell(2, to),
    );
  });

  it.each([
    { from: cell(1, "note"), key: "ArrowUp", to: cell("top", "note") },
    { from: cell("top", "note"), key: "ArrowDown", to: cell(1, "note") },
    { from: cell(3, "note"), key: "ArrowDown", to: cell("bottom", "note") },
    { from: cell("bottom", "note"), key: "ArrowUp", to: cell(3, "note") },
    { from: cell("top", "note"), key: "ArrowUp", to: title("note") },
    { from: cell("bottom", "note"), key: "ArrowDown", to: null },
  ])("$key goes from $from.id through the pinned rows", (move) => {
    const table = setup(PINNED);

    expect(getCellKeyTarget(table, move.from, toKey(move.key))).toEqual(
      move.to,
    );
  });

  it.each([
    { key: "Home", mods: { ctrlKey: true }, to: cell("top", "first") },
    { key: "Home", mods: { metaKey: true }, to: cell("top", "first") },
    { key: "End", mods: { ctrlKey: true }, to: cell("bottom", "role") },
  ])("$key with $mods goes to the corner with the pinned rows", (move) => {
    const table = setup(PINNED);
    const key = toKey(move.key, move.mods);

    expect(getCellKeyTarget(table, cell(2, "note"), key)).toEqual(move.to);
  });

  it.each(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageDown"])(
    "%s with Ctrl does not move the focus",
    (key) => {
      const table = setup();
      const event = toKey(key, { ctrlKey: true });

      expect(getCellKeyTarget(table, cell(2, "note"), event)).toBeNull();
    },
  );

  it("ArrowUp with Shift stays in the rows, because it selects cells", () => {
    const table = setup();
    const event = toKey("ArrowUp", { shiftKey: true });

    expect(getCellKeyTarget(table, cell(1, "note"), event)).toBeNull();
    expect(getCellKeyTarget(table, cell(2, "note"), event)).toEqual(
      cell(1, "note"),
    );
  });

  it.each([
    { name: "the title", props: {}, to: title("note") },
    {
      name: "the filter below the title",
      props: { headerFilters: true },
      to: filter("note"),
    },
  ])("ArrowUp in the first row goes to $name", ({ props, to }) => {
    const table = setup(props);

    expect(getCellKeyTarget(table, cell(1, "note"), toKey("ArrowUp"))).toEqual(
      to,
    );
  });

  it.each([
    { key: "ArrowDown", from: cell(1, "team"), to: cell(4, "team") },
    { key: "ArrowUp", from: cell(4, "team"), to: cell(1, "team") },
    { key: "ArrowLeft", from: cell(3, "name"), to: cell(1, "team") },
  ])("$key takes a cell over several rows as one cell", (move) => {
    const table = setup({
      columns: [{ field: "team" }, { field: "name" }],
      rows: ["a", "a", "a", "b"].map((team, index) => ({
        id: index + 1,
        team,
        name: `name ${index}`,
      })),
      rowSpanning: true,
    });

    expect(getCellKeyTarget(table, move.from, toKey(move.key))).toEqual(
      move.to,
    );
  });

  it.each([
    { key: "ArrowRight", from: cell(1, "first"), to: cell(1, "note") },
    { key: "ArrowLeft", from: cell(1, "note"), to: cell(1, "first") },
    { key: "ArrowDown", from: cell("top", "last"), to: cell(1, "first") },
  ])("$key takes a cell over two columns as one cell", (move) => {
    const table = setup({
      ...PINNED,
      columns: [
        { field: "first", colSpan: (_value, row) => ("first" in row ? 2 : 1) },
        { field: "last" },
        { field: "note" },
      ],
    });

    expect(getCellKeyTarget(table, move.from, toKey(move.key))).toEqual(
      move.to,
    );
  });
});

describe("PageDown, PageUp and the space key", () => {
  /** Two rows of 40 pixels fit into the view. */
  function setupView(props: Partial<DataTableProps> = {}) {
    const table = setup({ rows: makeRows(6), rowHeight: 40, ...props });
    table.store.setState({ viewportHeight: 100 });
    return table;
  }

  it.each([
    { key: "PageDown", from: 1, to: 3 },
    { key: " ", from: 1, to: 3 },
    { key: "PageUp", from: 5, to: 3 },
    // Less than one view is left.
    { key: "PageDown", from: 5, to: 6 },
    { key: "PageUp", from: 2, to: 1 },
  ])("'$key' goes from row $from to row $to", ({ key, from, to }) => {
    const table = setupView();

    expect(getCellKeyTarget(table, cell(from, "note"), toKey(key))).toEqual(
      cell(to, "note"),
    );
  });

  it("count the same rows below a row that is pinned at the top", () => {
    const table = setupView(PINNED);

    expect(getCellKeyTarget(table, cell(1, "note"), toKey("PageDown"))).toEqual(
      cell(3, "note"),
    );
  });

  it("go one row further before the table knows its height", () => {
    const table = setup({ rows: makeRows(6) });

    expect(getCellKeyTarget(table, cell(2, "note"), toKey("PageDown"))).toEqual(
      cell(3, "note"),
    );
  });

  it("go one row further if a row is higher than the view", () => {
    const table = setupView({ rowHeight: 300 });

    expect(getCellKeyTarget(table, cell(2, "note"), toKey("PageDown"))).toEqual(
      cell(3, "note"),
    );
  });

  it.each([
    { key: "PageDown", from: 6, mods: {} },
    { key: "PageUp", from: 1, mods: {} },
    { key: " ", from: 6, mods: {} },
    { key: " ", from: 1, mods: { shiftKey: true } },
    { key: "a", from: 1, mods: {} },
  ])("'$key' with $mods leaves the focus in row $from", (press) => {
    const table = setupView();
    const event = toKey(press.key, press.mods);

    expect(getCellKeyTarget(table, cell(press.from, "note"), event)).toBeNull();
  });
});

describe("a key on a title", () => {
  const WITH_ALL: Partial<DataTableProps> = {
    columnGroupingModel: GROUPS,
    headerFilters: true,
  };

  it.each([
    { from: filter("city"), key: "ArrowUp", to: title("city") },
    { from: title("city"), key: "ArrowUp", to: group(1, "city") },
    { from: group(1, "city"), key: "ArrowUp", to: group(0, "city") },
    { from: group(0, "city"), key: "ArrowUp", to: null },
    { from: group(0, "city"), key: "ArrowDown", to: group(1, "city") },
    { from: group(1, "city"), key: "ArrowDown", to: title("city") },
    { from: title("city"), key: "ArrowDown", to: filter("city") },
    { from: filter("city"), key: "ArrowDown", to: cell(1, "city") },
    // The title of a group answers with its first column.
    { from: title("last"), key: "ArrowUp", to: group(0, "first") },
    { from: title("role"), key: "ArrowUp", to: group(0, "city") },
    { from: title("note"), key: "ArrowUp", to: null },
  ])("$key goes from $from to $to", ({ from, key, to }) => {
    const table = setup(WITH_ALL);

    expect(getHeaderKeyTarget(table, from, toKey(key))).toEqual(to);
  });

  it.each([
    { from: group(0, "first"), key: "ArrowRight", to: group(0, "city") },
    { from: group(0, "city"), key: "ArrowLeft", to: group(0, "first") },
    { from: group(0, "city"), key: "ArrowRight", to: null },
    { from: group(0, "first"), key: "ArrowLeft", to: null },
    { from: group(1, "city"), key: "ArrowRight", to: null },
    { from: title("role"), key: "ArrowRight", to: null },
    { from: title("first"), key: "ArrowLeft", to: null },
    { from: filter("last"), key: "ArrowRight", to: filter("note") },
  ])("$key stays in the row of titles from $from", ({ from, key, to }) => {
    const table = setup(WITH_ALL);

    expect(getHeaderKeyTarget(table, from, toKey(key))).toEqual(to);
  });

  it.each([
    { from: title("note"), key: "ArrowRight", to: title("last") },
    { from: title("note"), key: "ArrowLeft", to: title("city") },
    { from: filter("note"), key: "ArrowLeft", to: filter("city") },
    { from: group(0, "first"), key: "ArrowLeft", to: group(0, "city") },
    { from: group(0, "city"), key: "ArrowRight", to: group(0, "first") },
  ])("$key goes from $from in a right-to-left page", ({ from, key, to }) => {
    const table = setup(WITH_ALL, "rtl");

    expect(getHeaderKeyTarget(table, from, toKey(key))).toEqual(to);
  });

  it.each([
    { from: title("note"), key: "Home", to: title("first") },
    { from: title("note"), key: "End", to: title("role") },
    { from: filter("note"), key: "Home", to: filter("first") },
    { from: filter("note"), key: "End", to: filter("role") },
  ])("$key goes from $from to the end of its row", ({ from, key, to }) => {
    const table = setup(WITH_ALL);

    expect(getHeaderKeyTarget(table, from, toKey(key))).toEqual(to);
  });

  it.each(["ArrowLeft", "ArrowDown", "Home", "End"])(
    "%s with Ctrl does not move the focus",
    (key) => {
      const table = setup(WITH_ALL);
      const event = toKey(key, { ctrlKey: true });

      expect(getHeaderKeyTarget(table, title("note"), event)).toBeNull();
    },
  );

  it.each(["PageDown", "PageUp", "a"])("%s does not move the focus", (key) => {
    const table = setup(WITH_ALL);

    expect(getHeaderKeyTarget(table, title("note"), toKey(key))).toBeNull();
  });

  it("ArrowDown stays on the title of a table without rows", () => {
    const table = setup({ rows: [] });

    expect(
      getHeaderKeyTarget(table, title("note"), toKey("ArrowDown")),
    ).toBeNull();
  });

  it("the arrows pass the columns without a filter above cards", () => {
    const table = setup({
      layout: "cards",
      headerFilters: true,
      columns: [
        { field: "first", filterable: false },
        { field: "last" },
        { field: "note", filterable: false },
        { field: "city" },
        { field: "role", filterable: false },
      ],
    });
    const press = (from: string, key: string) =>
      getHeaderKeyTarget(table, filter(from), toKey(key));

    expect(press("last", "ArrowRight")).toEqual(filter("city"));
    expect(press("city", "ArrowRight")).toBeNull();
    expect(press("city", "Home")).toEqual(filter("last"));
    expect(press("last", "End")).toEqual(filter("city"));
  });
});
