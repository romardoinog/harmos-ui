import { afterEach, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function setup(props: Partial<DataTableProps>) {
  const onClipboardCopy = vi.fn<(text: string) => void>();
  const { table, start } = createTable({
    label: "Values",
    rows: [],
    columns: [],
    onClipboardCopy,
    ...props,
  });
  stops.push(start());
  const { api } = table;
  /** Returns the copied text, or null if the table copied nothing. */
  async function copy() {
    await api.copySelection();
    return onClipboardCopy.mock.lastCall?.[0] ?? null;
  }
  return { api, copy };
}

const COLORS = [
  { value: "r", label: "Red" },
  { value: "g", label: "Green" },
];
const DAY = new Date(2026, 0, 31);

/** Copies the one cell of a table. */
function copyValue(
  value: unknown,
  column: Partial<DataTableColumn>,
  ignoreValueFormatterDuringExport: DataTableProps["ignoreValueFormatterDuringExport"],
) {
  const { api, copy } = setup({
    rows: [{ id: 1, value }],
    columns: [{ ...column, field: "value" }],
    ignoreValueFormatterDuringExport,
  });
  api.setCellFocus(1, "value");
  return copy();
}

describe("the copied text of a value", () => {
  const CASES: ReadonlyArray<
    [string, unknown, Partial<DataTableColumn>, string, string]
  > = [
    [
      "a formatted number",
      5,
      { type: "number", valueFormatter: () => "5 kg" },
      "5 kg",
      "5",
    ],
    ["a boolean", false, { type: "boolean" }, "false", "false"],
    ["an empty value", null, { type: "number" }, "", ""],
    [
      "a date",
      DAY,
      { type: "date" },
      new Intl.DateTimeFormat().format(DAY),
      DAY.toISOString(),
    ],
    ["an invalid date", new Date(Number.NaN), { type: "date" }, "", ""],
    [
      "a choice",
      "r",
      { type: "singleSelect", valueOptions: COLORS },
      "Red",
      "r",
    ],
    [
      "several choices",
      ["r", "g"],
      { type: "multiSelect", valueOptions: COLORS },
      "Red,Green",
      "r,g",
    ],
    [
      "several choices with an own separator",
      ["r", "g"],
      { type: "multiSelect", valueOptions: COLORS, separator: "|" },
      "Red|Green",
      "r|g",
    ],
    [
      "an object",
      { name: "Ana" },
      { valueFormatter: () => "Ana" },
      "Ana",
      "Ana",
    ],
  ];

  it.each(CASES)(
    "is the shown text of %s",
    async (_name, value, column, shown) => {
      await expect(copyValue(value, column, undefined)).resolves.toBe(shown);
    },
  );

  it.each(CASES)(
    "is the raw value of %s with `ignoreValueFormatterDuringExport`",
    async (_name, value, column, _shown, raw) => {
      await expect(copyValue(value, column, true)).resolves.toBe(raw);
    },
  );

  it.each([
    [{ clipboardExport: true }, "5"],
    [{ csvExport: true }, "5 kg"],
  ])("follows the setting of the clipboard in %o", async (option, text) => {
    const column = { valueFormatter: () => "5 kg" };

    await expect(copyValue(5, column, option)).resolves.toBe(text);
  });
});

describe("the quotes in a copied text", () => {
  it.each([
    ["the delimiter", "a\tb", '"a\tb"'],
    ["a line break", "a\nb", '"a\nb"'],
    ["a quote at its start", '"a" b', '"""a"" b"'],
    ["a quote in its middle", 'a "b"', 'a "b"'],
  ])("for a text with %s", async (_name, value, text) => {
    await expect(copyValue(value, {}, undefined)).resolves.toBe(text);
  });
});

it("keeps the value of each type in a copy and a paste of a row", async () => {
  const source = {
    text: 'a\t"b"\nc',
    count: -5.5,
    isOpen: false,
    due: DAY,
    at: new Date(2026, 0, 31, 15, 5, 9),
    color: "g",
    colors: ["g", "r"],
  };
  const { api, copy } = setup({
    rows: [{ id: 1, ...source }, { id: 2 }],
    columns: [
      { field: "text", editable: true },
      { field: "count", type: "number", editable: true },
      { field: "isOpen", type: "boolean", editable: true },
      { field: "due", type: "date", editable: true },
      { field: "at", type: "dateTime", editable: true },
      {
        field: "color",
        type: "singleSelect",
        valueOptions: COLORS,
        editable: true,
      },
      {
        field: "colors",
        type: "multiSelect",
        valueOptions: COLORS,
        editable: true,
      },
    ],
  });
  api.selectRow(1);
  const text = (await copy()) ?? "";
  api.setRowSelectionModel({ type: "include", ids: new Set([2]) });

  await api.pasteText(text);

  expect(api.getRow(2)).toEqual({ id: 2, ...source });
});

describe("what a copy takes", () => {
  const PEOPLE: Partial<DataTableProps> = {
    rows: [
      { id: 1, name: "Ana", city: "Cebu" },
      { id: 2, name: "Ben", city: "Davao" },
      { id: 3, name: "Cai", city: "Cebu" },
    ],
    columns: [{ field: "name" }, { field: "city" }],
  };

  it("leaves a gap in the selected cells empty", async () => {
    const { api, copy } = setup({ ...PEOPLE, cellSelection: true });
    api.setCellSelectionModel(
      new Map([
        [1, new Set(["name"])],
        [3, new Set(["city"])],
      ]),
    );

    await expect(copy()).resolves.toBe("Ana\t\n\tCebu");
  });

  it("takes the selected rows of every page in the order of the sort", async () => {
    const { api, copy } = setup({
      ...PEOPLE,
      pagination: true,
      pageSizeOptions: [1],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 1 } },
        sorting: { sortModel: [{ field: "name", sort: "desc" }] },
      },
    });
    api.selectRows([1, 3]);

    await expect(copy()).resolves.toBe("Cai\tCebu\nAna\tCebu");
  });

  it("leaves out the hidden columns and the row of a selected group", async () => {
    const { api, copy } = setup({
      ...PEOPLE,
      rowGroupingModel: ["city"],
      defaultGroupingExpansionDepth: -1,
      initialState: { columns: { columnVisibilityModel: { city: false } } },
    });
    api.setRowSelectionModel({
      type: "include",
      ids: new Set(api.getAllRowIds()),
    });

    await expect(copy()).resolves.toBe("Ana\nCai\nBen");
  });

  it("takes the focused cell with `rowSelection={false}`", async () => {
    const { api, copy } = setup({
      ...PEOPLE,
      rowSelection: false,
      rowSelectionModel: { type: "include", ids: new Set([2]) },
    });
    api.setCellFocus(1, "name");

    await expect(copy()).resolves.toBe("Ana");
  });

  it("copies nothing without a selection and a focused cell", async () => {
    await expect(setup(PEOPLE).copy()).resolves.toBeNull();
  });
});
