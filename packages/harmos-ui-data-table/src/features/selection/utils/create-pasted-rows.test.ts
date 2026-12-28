import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";

const stops: Array<() => void> = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const stop of stops.splice(0)) stop();
});

type CreateRows = NonNullable<
  NonNullable<DataTableProps["clipboardPasteOptions"]>["createRows"]
>;

/** A table with the row 1 and the focus on its first cell. */
function setup(createRows: CreateRows, props: Partial<DataTableProps> = {}) {
  const onClipboardPasteEnd =
    vi.fn<NonNullable<DataTableProps["onClipboardPasteEnd"]>>();
  const { table, start } = createTable({
    label: "Products",
    rows: [{ id: 1, name: "a", count: 1 }],
    columns: [
      { field: "name", editable: true },
      { field: "count", type: "number", editable: true },
    ],
    clipboardPasteOptions: { createRows },
    onClipboardPasteEnd,
    ...props,
  });
  stops.push(start());
  const { api } = table;
  api.setCellFocus(1, "name");
  const createdIds = () => [
    ...(onClipboardPasteEnd.mock.lastCall?.[0].createdRows.keys() ?? []),
  ];
  return { api, createdIds };
}

describe("the rows that a long paste adds", () => {
  it("come from the lines after the last row", async () => {
    const { api, createdIds } = setup(({ count, data }) =>
      data.map((_line, index) => ({ id: 10 + index, note: `1 of ${count}` })),
    );

    await api.pasteText("x\t5\ny\t6\nz\t7");

    expect([...api.getRowModels().values()]).toEqual([
      { id: 1, name: "x", count: 5 },
      { id: 10, note: "1 of 2", name: "y", count: 6 },
      { id: 11, note: "1 of 2", name: "z", count: 7 },
    ]);
    expect(createdIds()).toEqual([10, 11]);
  });

  it("start in the column of the focused cell", async () => {
    const { api } = setup(() => [{ id: 10, name: "new", count: 0 }]);
    api.setCellFocus(1, "count");

    await api.pasteText("5\n6");

    expect(api.getRow(10)).toEqual({ id: 10, name: "new", count: 6 });
  });

  it("keep their own value where a text does not fit or the column is locked", async () => {
    const { api } = setup(
      () => [{ id: 10, name: "new", count: 3, city: "Oslo" }],
      {
        columns: [
          { field: "name", editable: true },
          { field: "count", type: "number", editable: true },
          { field: "city" },
        ],
      },
    );

    await api.pasteText("x\t5\tRome\ny\tmany\tRome");

    expect(api.getRow(10)).toEqual({
      id: 10,
      name: "y",
      count: 3,
      city: "Oslo",
    });
  });

  it("take their values through the `valueSetter` of a column", async () => {
    const { api } = setup(() => [{ id: 10, person: { name: "" } }], {
      rows: [{ id: 1, person: { name: "a" } }],
      columns: [
        {
          field: "name",
          editable: true,
          valueSetter: (name, row) => ({ ...row, person: { name } }),
        },
      ],
    });

    await api.pasteText("x\ny");

    expect(api.getRow(10)).toEqual({ id: 10, person: { name: "y" } });
  });
});

describe("a long paste adds no row", () => {
  it("for a line without a text that fits", async () => {
    const { api } = setup(() => [{ id: 10 }, { id: 11 }]);
    api.setCellFocus(1, "count");

    await api.pasteText("5\nmany\n7");

    expect(api.getAllRowIds()).toEqual([1, 11]);
  });

  it("for a row of `createRows` with a known id, a second same id or no line", async () => {
    const { api, createdIds } = setup(() => [
      { id: 1 },
      { id: 10 },
      { id: 10 },
      { id: 11 },
    ]);

    await api.pasteText("x\t5\nknown\t6\nfirst\t7\nsecond\t8");

    expect([...api.getRowModels().values()]).toEqual([
      { id: 1, name: "x", count: 5 },
      { id: 10, name: "first", count: 7 },
    ]);
    expect(createdIds()).toEqual([10]);
  });

  it("for a row that `processRowUpdate` refuses, and tells the app why", async () => {
    const reason = new Error("The server is full.");
    const onProcessRowUpdateError = vi.fn();
    const { api, createdIds } = setup(() => [{ id: 10 }, { id: 11 }], {
      processRowUpdate: (row, _oldRow, { rowId }) => {
        if (rowId === 10) throw reason;
        return row;
      },
      onProcessRowUpdateError,
    });

    await api.pasteText("x\ny\nz");

    expect(api.getAllRowIds()).toEqual([1, 11]);
    expect(createdIds()).toEqual([11]);
    expect(onProcessRowUpdateError).toHaveBeenCalledWith(reason);
  });

  it("if `createRows` rejects, and keeps the values of the other rows", async () => {
    const reason = new Error("The app makes no rows.");
    const logError = vi.spyOn(console, "error").mockReturnValue();
    const { api } = setup(() => Promise.reject(reason));

    await api.pasteText("x\ny");

    expect([...api.getRowModels().values()]).toEqual([
      { id: 1, name: "x", count: 1 },
    ]);
    expect(logError).toHaveBeenCalledWith(reason);
  });

  it.each<[string, Partial<DataTableProps>]>([
    [
      "a next page",
      {
        rows: [
          { id: 1, name: "a" },
          { id: 2, name: "b" },
        ],
        pagination: true,
        pageSizeOptions: [1],
        initialState: {
          pagination: { paginationModel: { page: 0, pageSize: 1 } },
        },
      },
    ],
    [
      "pages of a server",
      { pagination: true, paginationMode: "server", rowCount: 1 },
    ],
    ["tree data", { treeData: true, getTreeDataPath: () => ["root"] }],
    [
      "row groups",
      {
        columns: [{ field: "name", editable: true }, { field: "count" }],
        rowGroupingModel: ["count"],
        defaultGroupingExpansionDepth: -1,
      },
    ],
  ])("with %s", async (_name, props) => {
    const { api } = setup(() => [{ id: 99 }], props);

    await api.pasteText("x\ny");

    expect(api.getRow(1)).toMatchObject({ name: "x" });
    expect(api.getRow(99)).toBeNull();
  });
});
