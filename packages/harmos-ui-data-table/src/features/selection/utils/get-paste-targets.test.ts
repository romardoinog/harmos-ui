import { afterEach, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

const FIELDS = ["a", "b", "c"];

const ROWS = [1, 2, 3, 4].map((id) => ({
  id,
  a: `a${id}`,
  b: `b${id}`,
  c: `c${id}`,
}));

/** A table of four rows with the cells `a1` to `c4`. */
function setup(props: Partial<DataTableProps> = {}) {
  const { table, start } = createTable({
    label: "Cells",
    rows: ROWS,
    columns: FIELDS.map((field) => ({ field, editable: true })),
    cellSelection: true,
    ...props,
  });
  stops.push(start());
  const { api } = table;
  /** The rows by id, each one with its cells in one text. */
  const grid = () =>
    ROWS.map(({ id }) =>
      FIELDS.map((field) => String(api.getCellValue(id, field))).join(" "),
    );
  const select = (cells: Record<number, ReadonlyArray<string>>) => {
    const entries = Object.entries(cells);
    api.setCellSelectionModel(
      new Map<RowId, ReadonlySet<string>>(
        entries.map(([id, fields]) => [Number(id), new Set(fields)]),
      ),
    );
  };
  return { api, grid, select };
}

describe("a paste from one cell on", () => {
  it("leaves out the lines and the cells that stand outside of the table", async () => {
    const { api, grid } = setup();
    api.setCellFocus(3, "b");

    await api.pasteText("1\t2\t3\n4\t5\t6\n7\t8\t9");

    expect(grid()).toEqual(["a1 b1 c1", "a2 b2 c2", "a3 1 2", "a4 4 5"]);
  });

  it("keeps the cells for which a shorter line has no text", async () => {
    const { api, grid } = setup();
    api.setCellFocus(1, "a");

    await api.pasteText("1\n2\t3");

    expect(grid()).toEqual(["1 b1 c1", "2 3 c2", "a3 b3 c3", "a4 b4 c4"]);
  });

  it("follows the shown order of the rows and columns", async () => {
    const { api, grid } = setup({
      initialState: {
        sorting: { sortModel: [{ field: "a", sort: "desc" }] },
        columns: { columnVisibilityModel: { b: false } },
      },
    });
    api.setCellFocus(4, "a");

    await api.pasteText("1\t2\n3\t4");

    expect(grid()).toEqual(["a1 b1 c1", "a2 b2 c2", "3 b3 4", "1 b4 2"]);
  });

  it("starts at the selected cell if no cell has the focus", async () => {
    const { api, grid, select } = setup();
    select({ 2: ["b"] });

    await api.pasteText("1");

    expect(grid()).toEqual(["a1 b1 c1", "a2 1 c2", "a3 b3 c3", "a4 b4 c4"]);
  });

  it("changes nothing without a focused or a selected cell", async () => {
    const { api, grid } = setup();

    await api.pasteText("1");

    expect(grid()).toEqual(["a1 b1 c1", "a2 b2 c2", "a3 b3 c3", "a4 b4 c4"]);
  });

  it.each([
    ["no lines", []],
    ["a line without cells", [[]]],
  ])("changes nothing if the split of the app gives %s", async (_, lines) => {
    const { api, grid } = setup({ splitClipboardPastedText: () => lines });
    api.setCellFocus(1, "a");

    await api.pasteText("1");

    expect(grid()).toEqual(["a1 b1 c1", "a2 b2 c2", "a3 b3 c3", "a4 b4 c4"]);
  });
});

describe("a paste into several selected cells", () => {
  const BLOCK = { 1: ["a", "b"], 2: ["a", "b"], 3: ["a", "b"] };

  it.each([
    ["repeats one text in every cell", "1", ["1 1", "1 1", "1 1"]],
    ["repeats one line in every row", "1\t2", ["1 2", "1 2", "1 2"]],
    ["repeats one column in every column", "1\n2\n3", ["1 1", "2 2", "3 3"]],
    [
      "repeats nothing if the lines do not fit a whole number of times",
      "1\t2\n3\t4",
      ["1 2", "3 4", "a3 b3"],
    ],
    [
      "changes no cell outside of the selection",
      "1\t2\t3\n4\t5\t6\n7\t8\t9\n10\t11\t12",
      ["1 2", "4 5", "7 8"],
    ],
  ])("%s", async (_name, text, expected) => {
    const { api, grid, select } = setup();
    select(BLOCK);

    await api.pasteText(text);

    const rows = expected.map((cells, index) => `${cells} c${index + 1}`);
    expect(grid()).toEqual([...rows, "a4 b4 c4"]);
  });

  it("keeps the cells in a gap, and counts them as a part of the block", async () => {
    const { api, grid, select } = setup();
    select({ 1: ["a"], 3: ["b"] });

    await api.pasteText("1\t2\n3\t4");

    expect(grid()).toEqual(["1 b1 c1", "a2 b2 c2", "a3 4 c3", "a4 b4 c4"]);
  });
});

describe("a paste into selected rows", () => {
  it("starts in the first column and repeats one line in each row", async () => {
    const { api, grid } = setup({ cellSelection: false });
    api.selectRows([2, 4]);
    api.setCellFocus(1, "c");

    await api.pasteText("1\t2");

    expect(grid()).toEqual(["a1 b1 c1", "1 2 c2", "a3 b3 c3", "1 2 c4"]);
  });

  it("does not repeat one text in the other columns", async () => {
    const { api, grid } = setup({ cellSelection: false });
    api.selectRow(2);

    await api.pasteText("1");

    expect(grid()).toEqual(["a1 b1 c1", "1 b2 c2", "a3 b3 c3", "a4 b4 c4"]);
  });

  it("goes to the focused cell with `rowSelection={false}`", async () => {
    const { api, grid } = setup({
      cellSelection: false,
      rowSelection: false,
      rowSelectionModel: { type: "include", ids: new Set([2]) },
    });
    api.setCellFocus(1, "c");

    await api.pasteText("1");

    expect(grid()).toEqual(["a1 b1 1", "a2 b2 c2", "a3 b3 c3", "a4 b4 c4"]);
  });
});
