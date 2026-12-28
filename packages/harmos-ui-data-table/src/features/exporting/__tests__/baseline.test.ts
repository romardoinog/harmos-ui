import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";
import { type ExcelExportOptions } from "../types";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** In the sheet, `name` is column A, `a` is B, `b` is C and `f` is D. */
const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "a", type: "number" },
  { field: "b", type: "number" },
  { field: "f", type: "number", allowFormulas: true },
];

/** The formula stands in the row with the id 1. */
function createRows(formula: string) {
  return [
    { id: 1, name: "Apple", kind: "x", a: 1, b: 10, f: formula },
    { id: 2, name: "Banana", kind: "y", a: 2, b: 20 },
    { id: 3, name: "Cherry", kind: "x", a: 3, b: 30 },
  ];
}

function readText(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

/** Exports a table with live formulas and reads one cell of the sheet. */
async function readCell(
  address: string,
  formula: string,
  options: ExcelExportOptions = {},
  props: Partial<DataTableProps> = {},
) {
  const { table } = createTable({
    label: "Items",
    columns: COLUMNS,
    rows: createRows(formula),
    ...props,
  });
  const zip = await readText(
    await table.api.getDataAsExcel({ escapeFormulas: false, ...options }),
  );
  const start = zip.indexOf("<worksheet");
  const end = zip.indexOf("</worksheet>");
  if (start < 0 || end < 0) throw new Error("The file has no readable sheet.");
  const xml = zip.slice(start, end + "</worksheet>".length);
  const sheet = new DOMParser().parseFromString(xml, "application/xml");
  const cell = Array.from(sheet.getElementsByTagName("c")).find(
    (element) => element.getAttribute("r") === address,
  );
  if (cell === undefined) throw new Error(`The sheet has no ${address}.`);
  const type = cell.getAttribute("t") ?? "n";
  const tagName = type === "inlineStr" ? "is" : "v";
  return {
    type,
    formula: cell.getElementsByTagName("f")[0]?.textContent ?? null,
    text: cell.getElementsByTagName(tagName)[0]?.textContent ?? null,
  };
}

/** Writes a range by its first column, first row, last column and last row. */
function rangeOf(...ends: [string, string, string, string]) {
  const [columnFrom, rowFrom, columnTo, rowTo] = ends;
  return `RANGE_REF(COLUMN_FROM(${columnFrom}),ROW_FROM(${rowFrom}),COLUMN_TO(${columnTo}),ROW_TO(${rowTo}))`;
}

const SUM_OF_A = '=SUM(COLUMN_VALUES("a"))';

describe("the address of a reference in the sheet", () => {
  it.each<[string, string, string, string]>([
    ["a field of the same row", "=a*b", "B2*C2", "10"],
    ["a cell by its names", '=REF(COLUMN("b"),ROW(3))', "C4", "30"],
    [
      "a cell by its position",
      "=REF(COLUMN_POSITION(3),ROW_POSITION(3))",
      "$C$4",
      "30",
    ],
    [
      "a cell by a name and a row position",
      '=REF(COLUMN("b"),ROW_POSITION(3))',
      "C$4",
      "30",
    ],
    [
      "a cell by a column position and a row id",
      "=REF(COLUMN_POSITION(2),ROW(2))",
      "$B3",
      "2",
    ],
    // A copy of the cell must still read every row, so the rows get a `$`.
    ["a whole column", SUM_OF_A, "SUM(B$2:B$4)", "6"],
    [
      "a range by positions",
      `=SUM(${rangeOf("2", "1", "3", "2")})`,
      "SUM(B2:C3)",
      "33",
    ],
    [
      "a range with a fixed corner",
      `=SUM(${rangeOf("FIXED(2)", "FIXED(1)", "3", "3")})`,
      "SUM($B$2:C4)",
      "66",
    ],
    [
      "a range by its distance from the cell",
      `=SUM(${rangeOf("ANCHOR(-2)", "ANCHOR(0)", "ANCHOR(-1)", "ANCHOR(1)")})`,
      "SUM(B2:C3)",
      "33",
    ],
    [
      "a range that goes past the last row",
      `=SUM(${rangeOf("2", "2", "2", "99")})`,
      "SUM(B3:B4)",
      "5",
    ],
  ])("names %s", async (_case, source, formula, text) => {
    expect(await readCell("D2", source)).toEqual({ type: "n", formula, text });
  });

  // The rows of the table count without the titles, so row 3 is row 4 of the sheet.
  it.each([
    ["=C3*2", "C4*2", "60"],
    ["=$C$3", "$C$4", "30"],
    ["=SUM(B1:C$2)", "SUM(B2:C$3)", "33"],
    ["=SUM(B:B)", "SUM(B$2:B$4)", "6"],
  ])("moves the A1 reference in %s", async (source, formula, text) => {
    const props = { formulaA1Notation: true };

    expect(await readCell("D2", source, {}, props)).toEqual({
      type: "n",
      formula,
      text,
    });
  });

  it("follows a row that a sort moves", async () => {
    const source = '=REF(COLUMN("b"),ROW(3))';
    const props: Partial<DataTableProps> = {
      sortModel: [{ field: "b", sort: "desc" }],
    };

    expect(await readCell("D4", source, {}, props)).toMatchObject({
      formula: "C2",
      text: "30",
    });
  });

  it("follows the order of the exported rows and columns", async () => {
    const source = '=REF(COLUMN("b"),ROW(3))-a';
    const options: ExcelExportOptions = {
      fields: ["b", "f", "a"],
      getRowsToExport: () => [3, 1],
    };

    expect(await readCell("B3", source, options)).toMatchObject({
      formula: "A2-C3",
      text: "29",
    });
  });

  it("covers a whole column with the rows of the groups in between", async () => {
    // The sheet has the group x in row 2, rows 1 and 3, the group y in row 5, and row 2.
    const props: Partial<DataTableProps> = {
      columns: [...COLUMNS, { field: "kind" }],
      rowGroupingModel: ["kind"],
    };

    expect(await readCell("D3", SUM_OF_A, {}, props)).toMatchObject({
      formula: "SUM(B$3:B$6)",
      text: "6",
    });
  });

  it("leaves a pinned row out of the column that it adds up", async () => {
    const props: Partial<DataTableProps> = {
      pinnedRows: { bottom: [{ id: "total", a: 100, f: SUM_OF_A }] },
    };

    expect(await readCell("D5", "", {}, props)).toMatchObject({
      formula: "SUM(B$2:B$4)",
      text: "6",
    });
  });
});

describe("a formula that reads a cell outside of the export", () => {
  it.each<{
    name: string;
    source: string;
    options?: ExcelExportOptions;
    address?: string;
    formula: string;
  }>([
    {
      name: "a field",
      source: "=a+1",
      options: { fields: ["f"] },
      address: "A2",
      formula: "#REF!+1",
    },
    {
      name: "a whole column",
      source: '=SUM(COLUMN_VALUES("b"),a)',
      options: { fields: ["a", "f"] },
      address: "B2",
      formula: "SUM(#REF!,A2)",
    },
    {
      name: "a cell of another row",
      source: '=REF(COLUMN("b"),ROW(3))*2',
      options: { getRowsToExport: () => [1, 2] },
      formula: "#REF!*2",
    },
    {
      name: "one row of a column",
      source: SUM_OF_A,
      options: { getRowsToExport: () => [1, 2] },
      formula: "SUM(#REF!)",
    },
    {
      name: "a position without a column",
      source: "=REF(COLUMN_POSITION(9),ROW_POSITION(1))",
      formula: "#REF!",
    },
    {
      name: "a range that starts before the first column",
      source: `=SUM(${rangeOf("ANCHOR(-9)", "ANCHOR(0)", "2", "2")})`,
      formula: "SUM(#REF!)",
    },
  ])(
    "has #REF! as its reference and its result for $name",
    async ({ source, options, address = "D2", formula }) => {
      expect(await readCell(address, source, options)).toEqual({
        type: "e",
        formula,
        text: "#REF!",
      });
    },
  );

  // Each range covers two cells, and the sheet would show a third one between them.
  it.each<{ name: string; source: string; options: ExcelExportOptions }>([
    {
      name: "row",
      source: `=SUM(${rangeOf("2", "1", "2", "2")})`,
      options: { getRowsToExport: () => [1, 3, 2] },
    },
    {
      name: "column",
      source: `=SUM(${rangeOf("2", "1", "3", "1")})`,
      options: { fields: ["a", "name", "b", "f"] },
    },
  ])(
    "has #REF! for a range with another $name inside of it",
    async ({ source, options }) => {
      expect(await readCell("D2", source, options)).toEqual({
        type: "e",
        formula: "SUM(#REF!)",
        text: "#REF!",
      });
    },
  );
});

describe("the last result of a live formula", () => {
  it.each<[string, string, string, string]>([
    ["=a>0", "B2>0", "b", "1"],
    ["=name", "A2", "str", "Apple"],
    ["=a/0", "B2/0", "e", "#DIV/0!"],
    // Excel knows `CONCAT` only with this prefix.
    ["=concat(a,b)", "_xlfn.CONCAT(B2,C2)", "str", "110"],
    ['=FORMATTED(REF(COLUMN("name"),ROW(2)))&"!"', 'A3&"!"', "str", "Banana!"],
  ])("stands beside %s", async (source, formula, type, text) => {
    expect(await readCell("D2", source)).toEqual({ type, formula, text });
  });
});

describe("a cell that holds the result instead of the formula", () => {
  it.each<[string, string, string]>([
    [
      "asks for the shown text of a number cell",
      '=FORMATTED(REF(COLUMN("a"),ROW(2)))',
      "2",
    ],
    [
      "asks for the shown text at a position",
      "=FORMATTED(REF(COLUMN_POSITION(1),ROW_POSITION(2)))",
      "Banana",
    ],
    ["lost the reference of FORMATTED", "=FORMATTED(#REF!)", "#REF!"],
    ["reads its own cell", "=f", "#CYCLE!"],
    ["is not complete", "=1+", "#ERROR!"],
    ["is longer than Excel allows", `=a${" ".repeat(8192)}+1`, "2"],
  ])("is written if the formula %s", async (_case, source, text) => {
    expect(await readCell("D2", source)).toMatchObject({ formula: null, text });
  });

  it("is a text that starts with = in a column without formulas", async () => {
    const props = { rows: [{ id: 1, name: "=1+1" }] };

    expect(await readCell("A2", "", {}, props)).toEqual({
      type: "inlineStr",
      formula: null,
      text: "=1+1",
    });
  });
});

describe("a live formula below other rows of the sheet", () => {
  const PROPS: Partial<DataTableProps> = {
    columnGroupingModel: [
      { groupId: "Numbers", children: [{ field: "a" }, { field: "b" }] },
    ],
  };

  it.each<{
    name: string;
    options: ExcelExportOptions;
    address: string;
    formula: string;
  }>([
    {
      name: "both rows of titles",
      options: {},
      address: "D3",
      formula: "SUM(B$3:B$5)",
    },
    {
      name: "only the titles of the groups",
      options: { includeHeaders: false },
      address: "D2",
      formula: "SUM(B$2:B$4)",
    },
    {
      name: "only the titles of the columns",
      options: { includeColumnGroupsHeaders: false },
      address: "D2",
      formula: "SUM(B$2:B$4)",
    },
    {
      name: "no titles",
      options: { includeHeaders: false, includeColumnGroupsHeaders: false },
      address: "D1",
      formula: "SUM(B$1:B$3)",
    },
    {
      name: "two rows of the app and both rows of titles",
      options: { rowsBefore: [["Report"], ["2026"]] },
      address: "D5",
      formula: "SUM(B$5:B$7)",
    },
  ])("counts $name", async ({ options, address, formula }) => {
    expect(await readCell(address, SUM_OF_A, options, PROPS)).toEqual({
      type: "n",
      formula,
      text: "6",
    });
  });
});
