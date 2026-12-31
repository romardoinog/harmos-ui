import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

/** The value of the cell before each paste. No case gives it as a result. */
const OLD = "old value";

/** Pastes a text into the one cell of a table, and returns what the row then holds. */
async function paste(
  text: string,
  column: Partial<DataTableColumn>,
  props: Partial<DataTableProps> = {},
): Promise<unknown> {
  const { table, start } = createTable({
    label: "Values",
    rows: [{ id: 1, kind: "fruit", value: OLD }],
    columns: [{ editable: true, ...column, field: "value" }],
    ...props,
  });
  stops.push(start());
  table.api.setCellFocus(1, "value");
  await table.api.pasteText(text);
  return Reflect.get(table.api.getRow(1) ?? {}, "value");
}

const SIZES = [
  { value: "s", label: "Small" },
  { value: "l", label: "Large" },
];

describe("a pasted text", () => {
  it.each<[NonNullable<DataTableColumn["type"]>, string, unknown]>([
    ["number", "42", 42],
    ["number", " -5.5 ", -5.5],
    ["number", "1e3", 1000],
    ["number", "0", 0],
    ["boolean", "TRUE", true],
    ["boolean", " Yes ", true],
    ["boolean", "1", true],
    ["boolean", "False", false],
    ["boolean", "no", false],
    ["boolean", "0", false],
    ["date", " 2026-01-31 ", new Date(2026, 0, 31)],
    ["dateTime", "2026-01-31T10:30", new Date(2026, 0, 31, 10, 30)],
    ["dateTime", "2026-01-31", new Date(2026, 0, 31)],
    ["string", "  a  ", "  a  "],
    ["longText", "  a  ", "  a  "],
    ["custom", "  a  ", "  a  "],
  ])("gives a %s column the value of '%s'", async (type, text, value) => {
    await expect(paste(text, { type })).resolves.toEqual(value);
  });

  it.each<[NonNullable<DataTableColumn["type"]>, string]>([
    ["number", "abc"],
    ["number", "12 kg"],
    ["number", "1,234"],
    ["boolean", "maybe"],
    ["boolean", "2"],
    ["date", "soon"],
    ["dateTime", "soon"],
    ["singleSelect", "Small"],
    ["multiSelect", "Small"],
  ])(
    "leaves the cell of a %s column if '%s' does not fit",
    async (type, text) => {
      await expect(paste(text, { type })).resolves.toBe(OLD);
    },
  );

  // The one line break stands for one empty cell. An empty clipboard pastes nothing.
  it.each<[NonNullable<DataTableColumn["type"]>, unknown]>([
    ["number", null],
    ["boolean", null],
    ["date", null],
    ["dateTime", null],
    ["singleSelect", null],
    ["multiSelect", []],
    ["string", ""],
    ["longText", ""],
  ])("empties a %s cell if it is empty", async (type, value) => {
    await expect(paste("\n", { type })).resolves.toEqual(value);
  });

  it("changes nothing if the clipboard is empty", async () => {
    await expect(paste("", { type: "string" })).resolves.toBe(OLD);
  });
});

describe("a text that is pasted into a singleSelect column", () => {
  it.each<[string, DataTableColumn["valueOptions"], string, unknown]>([
    ["a label", SIZES, "Large", "l"],
    ["a value", SIZES, " l ", "l"],
    ["a plain text option", ["s", "l"], "l", "l"],
    ["a number option", [1, 2], "2", 2],
    [
      "the label of one option and the value of another",
      [
        { value: "a", label: "b" },
        { value: "b", label: "a" },
      ],
      "a",
      "b",
    ],
  ])("takes %s", async (_name, valueOptions, text, value) => {
    const column = { type: "singleSelect", valueOptions } as const;

    await expect(paste(text, column)).resolves.toBe(value);
  });

  it.each(["Medium", "small"])("refuses '%s'", async (text) => {
    const column = { type: "singleSelect", valueOptions: SIZES } as const;

    await expect(paste(text, column)).resolves.toBe(OLD);
  });

  it.each([
    ["Apple", "a"],
    ["Carrot", OLD],
  ])("reads '%s' with the options of its row", async (text, value) => {
    const valueOptions: DataTableColumn["valueOptions"] = ({ row }) =>
      row != null && Reflect.get(row, "kind") === "fruit"
        ? [{ value: "a", label: "Apple" }]
        : [{ value: "c", label: "Carrot" }];

    await expect(
      paste(text, { type: "singleSelect", valueOptions }),
    ).resolves.toBe(value);
  });
});

describe("a text that is pasted into a multiSelect column", () => {
  it.each([
    ["Small, l", undefined, ["s", "l"]],
    ["Large", undefined, ["l"]],
    ["Small | Large", "|", ["s", "l"]],
    ["Small,Medium", undefined, OLD],
    ["Small,Large", "|", OLD],
  ])("%s with the separator %s", async (text, separator, value) => {
    const column = { type: "multiSelect", valueOptions: SIZES } as const;

    await expect(paste(text, { ...column, separator })).resolves.toEqual(value);
  });
});

describe("the parsers of a column", () => {
  it.each([
    ["12 kg", "fruit: 12 kg"],
    ["skip", OLD],
    ["none", null],
  ])("lets `pastedValueParser` decide about '%s'", async (text, value) => {
    const column: Partial<DataTableColumn> = {
      type: "number",
      pastedValueParser: (pasted, row) => {
        if (pasted === "skip") return undefined;
        if (pasted === "none") return null;
        return `${String(Reflect.get(row, "kind"))}: ${pasted}`;
      },
      valueParser: () => "not used",
    };

    await expect(paste(text, column)).resolves.toBe(value);
  });

  it.each([
    ["the value of the type", "12", 24],
    ["the text if the type cannot read it", "12 kg", "read 12 kg"],
    ["null for an empty text", "\n", "read null"],
  ])("gives `valueParser` %s", async (_name, text, value) => {
    const column: Partial<DataTableColumn> = {
      type: "number",
      valueParser: (input) =>
        typeof input === "number" ? input * 2 : `read ${String(input)}`,
    };

    await expect(paste(text, column)).resolves.toBe(value);
  });
});

describe("a pasted formula", () => {
  // While the code of the formulas loads, a column holds no formula, only a text.
  beforeAll(async () => {
    await loadFormulaRuntime();
  });

  it("is stored as it is, without a call of the parsers", async () => {
    const parser = vi.fn(() => "parsed");
    const column: Partial<DataTableColumn> = {
      type: "number",
      allowFormulas: true,
      pastedValueParser: parser,
      valueParser: parser,
    };

    await expect(paste("=1+1", column)).resolves.toBe("=1+1");
    expect(parser).not.toHaveBeenCalled();
  });

  it.each<[string, Partial<DataTableColumn>, Partial<DataTableProps>]>([
    ["the column allows none", {}, {}],
    [
      "the table has `disableFormulas`",
      { allowFormulas: true },
      { disableFormulas: true },
    ],
  ])("is a text that fits no number if %s", async (_name, column, props) => {
    const pasted = paste("=1+1", { ...column, type: "number" }, props);

    await expect(pasted).resolves.toBe(OLD);
  });
});
