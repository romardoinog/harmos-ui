import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { type CellCoordinates } from "../types";

afterEach(cleanup);

const FIELDS = ["a", "b", "c", "d"];
const ROW_IDS = [1, 2, 3, 4, 5];

type Cells = ReadonlyArray<CellCoordinates>;

/** Shows five rows with the cells `a1` to `d5`. */
function renderGrid(props: Partial<DataTableProps> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi>();
  const onPasteEnd = vi.fn();
  render(
    <DataTable
      label="Cells"
      rows={ROW_IDS.map((id) => ({
        id,
        ...Object.fromEntries(FIELDS.map((field) => [field, `${field}${id}`])),
      }))}
      columns={FIELDS.map((field) => ({ field, editable: true }))}
      apiRef={apiRef}
      cellSelection
      cellSelectionFillHandle
      {...props}
    />,
  );
  if (apiRef.current == null) throw new Error("The table gave no api.");
  const api = apiRef.current;
  api.subscribeEvent("clipboardPasteEnd", onPasteEnd);

  function cell({ id, field }: CellCoordinates) {
    const element = api.getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  /** Selects the cells and puts the focus on the first one. */
  async function select(cells: Cells) {
    const [first] = cells;
    if (first === undefined) throw new Error("There is no cell to select.");
    await user.click(cell(first));
    act(() => {
      for (const corner of cells) api.selectCellRange(corner, corner, true);
    });
  }

  async function selectBlock(start: CellCoordinates, end: CellCoordinates) {
    await user.click(cell(start));
    act(() => api.selectCellRange(start, end));
  }

  async function drag(to: CellCoordinates) {
    await user.pointer([
      {
        keys: "[MouseLeft>]",
        target: screen.getByLabelText(EDITING_LABELS.fillHandle),
      },
      { target: cell(to) },
      { keys: "[/MouseLeft]" },
    ]);
    await waitFor(() => expect(onPasteEnd).toHaveBeenCalled());
  }

  /** Presses Ctrl and a key, and waits for the fill. */
  async function pressFill(key: "d" | "r") {
    await user.keyboard(`{Control>}${key}{/Control}`);
    await waitFor(() => expect(onPasteEnd).toHaveBeenCalled());
  }

  /** The cells whose value changed, each one with its value. */
  const changes = () =>
    ROW_IDS.flatMap((id) =>
      FIELDS.map((field) => ({
        name: `${field}${id}`,
        value: api.getCellValue(id, field),
      }))
        .filter(({ name, value }) => value !== name)
        .map(({ name, value }) => `${name}=${String(value)}`),
    );

  return { api, user, select, selectBlock, drag, pressFill, changes };
}

describe("a drag of the fill handle", () => {
  it.each<{
    name: string;
    from: [CellCoordinates, CellCoordinates];
    to: CellCoordinates;
    expected: ReadonlyArray<string>;
  }>([
    {
      name: "repeats two rows downwards from the first one",
      from: [
        { id: 1, field: "a" },
        { id: 2, field: "a" },
      ],
      to: { id: 5, field: "a" },
      expected: ["a3=a1", "a4=a2", "a5=a1"],
    },
    {
      name: "repeats two rows upwards from the last one",
      from: [
        { id: 4, field: "a" },
        { id: 5, field: "a" },
      ],
      to: { id: 1, field: "a" },
      expected: ["a1=a5", "a2=a4", "a3=a5"],
    },
    {
      name: "repeats a column to the right in each selected row",
      from: [
        { id: 1, field: "a" },
        { id: 2, field: "a" },
      ],
      to: { id: 2, field: "c" },
      expected: ["b1=a1", "c1=a1", "b2=a2", "c2=a2"],
    },
    {
      name: "repeats two columns to the left from the last one",
      from: [
        { id: 1, field: "c" },
        { id: 1, field: "d" },
      ],
      to: { id: 1, field: "a" },
      expected: ["a1=c1", "b1=d1"],
    },
    {
      name: "goes along the rows if the pointer is as many rows as columns away",
      from: [
        { id: 1, field: "a" },
        { id: 1, field: "a" },
      ],
      to: { id: 2, field: "b" },
      expected: ["a2=a1"],
    },
    {
      name: "goes along the columns if the pointer is more columns away",
      from: [
        { id: 1, field: "a" },
        { id: 1, field: "a" },
      ],
      to: { id: 2, field: "c" },
      expected: ["b1=a1", "c1=a1"],
    },
  ])("$name", async ({ from: [start, end], to, expected }) => {
    const { selectBlock, drag, changes } = renderGrid();
    await selectBlock(start, end);

    await drag(to);

    expect(changes()).toEqual(expected);
  });
});

describe("Ctrl+D", () => {
  it("copies the first selected cell of each column over a gap", async () => {
    const { select, pressFill, changes } = renderGrid();
    await select([
      { id: 1, field: "a" },
      { id: 3, field: "a" },
      { id: 2, field: "b" },
      { id: 5, field: "b" },
    ]);

    await pressFill("d");

    expect(changes()).toEqual(["a3=a1", "b5=b2"]);
  });

  it("copies one selected row into the row below", async () => {
    const { selectBlock, pressFill, changes } = renderGrid();
    await selectBlock({ id: 2, field: "a" }, { id: 2, field: "c" });

    await pressFill("d");

    expect(changes()).toEqual(["a3=a2", "b3=b2", "c3=c2"]);
  });
});

describe("Ctrl+R", () => {
  it("copies the first selected cell of each row over a gap", async () => {
    const { select, pressFill, changes } = renderGrid();
    await select([
      { id: 1, field: "a" },
      { id: 1, field: "c" },
      { id: 2, field: "b" },
      { id: 2, field: "d" },
    ]);

    await pressFill("r");

    expect(changes()).toEqual(["c1=a1", "d2=b2"]);
  });

  it("copies one selected column into the next column", async () => {
    const { api, selectBlock, pressFill, changes } = renderGrid();
    await selectBlock({ id: 1, field: "b" }, { id: 2, field: "b" });

    await pressFill("r");

    expect(changes()).toEqual(["c1=b1", "c2=b2"]);
    // Only a single cell takes the selection with it.
    expect(api.getSelectedCellsAsArray()).toEqual([
      { id: 1, field: "b" },
      { id: 2, field: "b" },
    ]);
  });
});

it.each([
  ["Ctrl+D in the last row", "d", { id: 5, field: "a" }],
  ["Ctrl+R in the last column", "r", { id: 1, field: "d" }],
])("changes nothing with %s", async (_name, key, cell) => {
  const onClipboardPasteStart = vi.fn();
  const { api, user, selectBlock, changes } = renderGrid();
  api.subscribeEvent("clipboardPasteStart", onClipboardPasteStart);
  await selectBlock(cell, cell);

  await user.keyboard(`{Control>}${key}{/Control}`);

  // A fill starts in the same turn as its key, so none started.
  expect(onClipboardPasteStart).not.toHaveBeenCalled();
  expect(changes()).toEqual([]);
  expect(api.getSelectedCellsAsArray()).toEqual([cell]);
});

describe("the value of a filled cell", () => {
  /** Fills from the column `from` into the column `to` of the same row. */
  async function fillRight(
    value: unknown,
    from: Partial<DataTableColumn>,
    to: Partial<DataTableColumn>,
  ) {
    const { api, selectBlock, pressFill } = renderGrid({
      rows: [{ id: 1, a: value, b: "old" }],
      columns: [
        { ...from, field: "a" },
        { editable: true, ...to, field: "b" },
      ],
    });
    await selectBlock({ id: 1, field: "a" }, { id: 1, field: "b" });
    await pressFill("r");
    return api.getCellValue(1, "b");
  }

  const SIZES = [{ value: "s", label: "Small" }];

  it.each<
    [
      string,
      unknown,
      Partial<DataTableColumn>,
      Partial<DataTableColumn>,
      unknown,
    ]
  >([
    ["a text with a number", "42", {}, { type: "number" }, 42],
    ["a text without a number", "many", {}, { type: "number" }, "old"],
    [
      "a formatted number",
      42,
      { type: "number", valueFormatter: () => "42 kg" },
      {},
      "42",
    ],
    ["a boolean", true, { type: "boolean" }, {}, "true"],
    [
      "a choice",
      "s",
      { type: "singleSelect", valueOptions: SIZES },
      { type: "singleSelect", valueOptions: SIZES },
      "s",
    ],
    [
      "a text with an own parser",
      "x",
      {},
      { pastedValueParser: (text) => `read ${text}` },
      "read x",
    ],
  ])(
    "comes from %s in another column",
    async (_name, value, from, to, expected) => {
      await expect(fillRight(value, from, to)).resolves.toBe(expected);
    },
  );

  /** Fills the column `a` from row 1 into row 2, and returns row 2. */
  async function fillDown(
    rows: ReadonlyArray<object>,
    column: Partial<DataTableColumn>,
  ) {
    const { api, selectBlock, pressFill } = renderGrid({
      rows,
      columns: [{ editable: true, ...column, field: "a" }],
    });
    await selectBlock({ id: 1, field: "a" }, { id: 2, field: "a" });
    await pressFill("d");
    return api.getRow(2);
  }

  it.each<[string, unknown, Partial<DataTableColumn>]>([
    ["a list", ["s"], { type: "multiSelect", valueOptions: SIZES }],
    ["a date", new Date(2026, 0, 31), { type: "date" }],
    ["an empty value", null, { type: "number" }],
    [
      "a value that no option has",
      "xl",
      { type: "singleSelect", valueOptions: SIZES },
    ],
  ])("is the same as %s in the same column", async (_name, value, column) => {
    const rows = [
      { id: 1, a: value },
      { id: 2, a: "old" },
    ];

    await expect(fillDown(rows, column)).resolves.toEqual({ id: 2, a: value });
  });

  it("goes through the `pastedValueParser` of the same column", async () => {
    const rows = [
      { id: 1, a: 5 },
      { id: 2, a: 0 },
    ];
    const column: Partial<DataTableColumn> = {
      type: "number",
      pastedValueParser: (text) => Number(text) * 10,
    };

    await expect(fillDown(rows, column)).resolves.toEqual({ id: 2, a: 50 });
  });

  it("goes through the `valueSetter` of the same column", async () => {
    const rows = [
      { id: 1, person: { name: "Ana" } },
      { id: 2, person: { name: "Ben" } },
    ];
    const column: Partial<DataTableColumn> = {
      valueGetter: (_value, row) => {
        const person: unknown = Reflect.get(row, "person");
        return typeof person === "object" && person != null
          ? Reflect.get(person, "name")
          : null;
      },
      valueSetter: (name, row) => ({ ...row, person: { name } }),
    };

    await expect(fillDown(rows, column)).resolves.toEqual({
      id: 2,
      person: { name: "Ana" },
    });
  });

  it("is the stored value if a `valueGetter` shows another one", async () => {
    const rows = [
      { id: 1, a: 5 },
      { id: 2, a: 0 },
    ];
    const column: Partial<DataTableColumn> = {
      type: "number",
      valueGetter: (value) => Number(value) * 100,
    };

    await expect(fillDown(rows, column)).resolves.toEqual({ id: 2, a: 5 });
  });
});
