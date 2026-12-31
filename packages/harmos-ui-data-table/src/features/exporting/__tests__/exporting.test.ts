import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";
import { type CsvExportOptions, type ExcelExportOptions } from "../types";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name", headerName: "Name" },
  { field: "price", headerName: "Price", type: "number" },
  { field: "qty", type: "number" },
];

const ROWS = [
  { id: 1, name: "Apple", price: 10, qty: 2 },
  { id: 2, name: "Banana", price: 5, qty: 4 },
  { id: 3, name: "Cherry", price: 8, qty: 1 },
];

function setup(props: Partial<DataTableProps> = {}) {
  return createTable({
    label: "Items",
    columns: COLUMNS,
    rows: ROWS,
    ...props,
  }).table.api;
}

/** Reads CSV text with quoted or unquoted cells. */
function parseCsv(text: string, delimiter = ",") {
  const rows: Array<Array<string>> = [];
  let row: Array<string> = [];
  let cell = "";
  let isQuoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text.charAt(index);
    if (isQuoted && char === '"' && text.charAt(index + 1) === '"') {
      cell += '"';
      index++;
    } else if (char === '"' && (isQuoted || cell === "")) {
      isQuoted = !isQuoted;
    } else if (!isQuoted && char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (!isQuoted && (char === "\n" || char === "\r")) {
      if (char === "\r" && text.charAt(index + 1) === "\n") index++;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) rows.push([...row, cell]);
  return rows;
}

async function csv(props: Partial<DataTableProps>, options?: CsvExportOptions) {
  const text = await setup(props).getDataAsCsv(options);
  return parseCsv(text, options?.delimiter);
}

async function names(
  props: Partial<DataTableProps>,
  options?: CsvExportOptions,
) {
  const rows = await csv(props, {
    ...options,
    fields: ["name"],
    includeHeaders: false,
  });
  return rows.map(([name]) => name);
}

const GROUPED: Partial<DataTableProps> = {
  columnGroupingModel: [
    {
      groupId: "Product",
      children: [{ field: "name" }, { field: "price" }],
    },
  ],
};

describe("CSV text", () => {
  it("writes the titles and every row, without a byte order mark", async () => {
    const text = await setup().getDataAsCsv();

    expect(text.startsWith("\uFEFF")).toBe(false);
    expect(parseCsv(text)).toEqual([
      ["Name", "Price", "qty"],
      ["Apple", "10", "2"],
      ["Banana", "5", "4"],
      ["Cherry", "8", "1"],
    ]);
  });

  it.each([",", ";", "\t"])(
    "keeps delimiters, quotes and line breaks in a cell with %j",
    async (delimiter) => {
      const name = `a,b;c\td "e"\nf`;
      const rows = [{ id: 1, name, price: 1, qty: 1 }];

      expect((await csv({ rows }, { delimiter }))[1]).toEqual([name, "1", "1"]);
    },
  );

  const columns: ReadonlyArray<DataTableColumn> = [
    { field: "name" },
    { field: "price", disableExport: true },
    { field: "qty" },
  ];

  it.each<[string, CsvExportOptions, ReadonlyArray<string>]>([
    ["only the visible columns", {}, ["name"]],
    ["hidden columns with allColumns", { allColumns: true }, ["name", "qty"]],
    [
      "exactly the fields, in their order",
      { fields: ["qty", "price"] },
      ["qty", "price"],
    ],
  ])("exports %s", async (_case, options, titles) => {
    const [header] = await csv(
      { columns, columnVisibilityModel: { qty: false } },
      options,
    );

    expect(header).toEqual(titles);
  });

  it("exports the rows after the filter and the sort, on every page", async () => {
    const rows = await names({
      initialState: {
        filter: {
          filterModel: {
            items: [{ field: "price", operator: ">", value: 6 }],
          },
        },
        sorting: { sortModel: [{ field: "price", sort: "asc" }] },
        pagination: { paginationModel: { page: 0, pageSize: 1 } },
      },
    });

    expect(rows).toEqual(["Cherry", "Apple"]);
  });

  it.each<["include" | "exclude", ReadonlyArray<string>]>([
    ["include", ["Banana"]],
    ["exclude", ["Apple", "Cherry"]],
  ])("exports the rows of an %s selection", async (type, expected) => {
    const rows = await names({
      rowSelectionModel: { type, ids: new Set([2]) },
    });

    expect(rows).toHaveLength(expected.length);
    expect(rows).toEqual(expect.arrayContaining([...expected]));
  });

  it("lets getRowsToExport win over the selection", async () => {
    const rows = await names(
      { rowSelectionModel: { type: "include", ids: new Set([2]) } },
      { getRowsToExport: () => [3, 1] },
    );

    expect(rows).toHaveLength(2);
    expect(rows).toEqual(expect.arrayContaining(["Cherry", "Apple"]));
  });

  it("leaves the titles out with includeHeaders false", async () => {
    const [first] = await csv({}, { includeHeaders: false });

    expect(first).toEqual(["Apple", "10", "2"]);
  });

  it.each<[boolean | undefined, number]>([
    [undefined, 5],
    [false, 4],
  ])("writes the group titles with %s", async (include, lines) => {
    const table = await csv(GROUPED, { includeColumnGroupsHeaders: include });

    expect(table).toHaveLength(lines);
    expect(table[0]?.includes("Product")).toBe(lines === 5);
  });

  it.each(["=1+1", "+1+1", "-cmd", "@SUM(A1)"])(
    "stops a spreadsheet from running %s",
    async (name) => {
      const rows = [{ id: 1, name, price: -5, qty: 1 }];

      const [, escaped] = await csv({ rows });
      const [, raw] = await csv({ rows }, { escapeFormulas: false });

      expect(escaped?.[0]).toContain(name);
      expect(escaped?.[0]).not.toMatch(/^[=+\-@]/);
      expect(escaped?.[1]).toBe("-5");
      expect(raw?.[0]).toBe(name);
    },
  );

  it.each<[DataTableProps["ignoreValueFormatterDuringExport"], string]>([
    [undefined, "$10"],
    [true, "10"],
    [{ csvExport: true }, "10"],
    [{ clipboardExport: true }, "$10"],
  ])("uses the formatter with ignore %j: %s", async (ignore, expected) => {
    const table = await csv({
      columns: [
        {
          field: "price",
          type: "number",
          valueFormatter: (value) => `$${String(value)}`,
        },
      ],
      ignoreValueFormatterDuringExport: ignore,
    });

    expect(table[1]).toEqual([expected]);
  });

  it("writes computed, read, empty and listed values", async () => {
    const table = await csv({
      columns: [
        { field: "total", allowFormulas: true },
        { field: "size", valueGetter: (value) => `${String(value)} cm` },
        { field: "note" },
        { field: "tags", type: "multiSelect", valueOptions: ["a", "b"] },
        {
          field: "labels",
          type: "multiSelect",
          valueOptions: ["a", "b"],
          separator: " | ",
        },
      ],
      rows: [
        {
          id: 1,
          total: "=2*10",
          size: 3,
          note: null,
          tags: ["a", "b"],
          labels: ["a", "b"],
        },
      ],
    });

    expect(table[1]).toEqual(["20", "3 cm", "", "a,b", "a | b"]);
  });
});

interface Cell {
  text: string;
  type: string | null;
  formula: string | null;
  style: number;
}

function readText(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function parsePart(zip: string, root: string) {
  const start = zip.indexOf(`<${root}`);
  const end = zip.indexOf(`</${root}>`);
  if (start < 0 || end < 0) return null;
  const xml = zip.slice(start, end + root.length + 3);
  return new DOMParser().parseFromString(xml, "application/xml");
}

async function excel(
  props: Partial<DataTableProps> = {},
  options?: ExcelExportOptions,
) {
  const zip = await readText(await setup(props).getDataAsExcel(options));
  const shared = Array.from(
    parsePart(zip, "sst")?.getElementsByTagName("si") ?? [],
    (item) => item.textContent ?? "",
  );
  const sheet = parsePart(zip, "worksheet");
  if (sheet === null) throw new Error("The file has no readable sheet.");
  const cells = new Map<string, Cell>();
  for (const element of Array.from(sheet.getElementsByTagName("c"))) {
    const type = element.getAttribute("t");
    const value = element.getElementsByTagName("v")[0]?.textContent ?? "";
    const inline = element.getElementsByTagName("is")[0]?.textContent ?? "";
    let text = type === "inlineStr" ? inline : value;
    if (type === "s") text = shared[Number(value)] ?? "";
    cells.set(element.getAttribute("r") ?? "", {
      text,
      type,
      formula: element.getElementsByTagName("f")[0]?.textContent ?? null,
      style: Number(element.getAttribute("s") ?? 0),
    });
  }
  const read = (...refs: ReadonlyArray<string>) =>
    refs.map((ref) => cells.get(ref)?.text);
  return { zip, sheet, cells, read };
}

const FORMULA_PROPS: Partial<DataTableProps> = {
  columns: [
    { field: "name" },
    { field: "price", type: "number" },
    { field: "qty", type: "number" },
    { field: "total", type: "number", allowFormulas: true },
  ],
  rows: [{ id: 1, name: "Apple", price: 10, qty: 2, total: "=price*qty" }],
};

describe("Excel file", () => {
  it("writes typed cells under the titles", async () => {
    const { cells, read } = await excel({
      columns: [
        { field: "name", headerName: "Name" },
        {
          field: "price",
          type: "number",
          valueFormatter: (value) => `$${String(value)}`,
        },
        { field: "sold", type: "boolean" },
        { field: "day", type: "date" },
      ],
      rows: [
        {
          id: 1,
          name: "Apple",
          price: 10,
          sold: true,
          day: new Date(2026, 0, 15),
        },
      ],
    });

    expect(read("A1", "B1", "A2", "B2", "C2")).toEqual([
      "Name",
      "price",
      "Apple",
      "10",
      "1",
    ]);
    expect([null, "n"]).toContain(cells.get("B2")?.type);
    expect(cells.get("C2")?.type).toBe("b");
    expect([null, "n"]).toContain(cells.get("D2")?.type);
    expect(Number(cells.get("D2")?.text)).toBeGreaterThan(0);
  });

  it("writes the value of a formula cell by default", async () => {
    const { cells } = await excel(FORMULA_PROPS);

    expect(cells.get("D2")).toMatchObject({ text: "20", formula: null });
  });

  it.each<[string, ExcelExportOptions, string, ReadonlyArray<string>]>([
    ["under the titles", {}, "D2", ["B2", "C2"]],
    ["below rowsBefore", { rowsBefore: [["Report"]] }, "D3", ["B3", "C3"]],
    ["without titles", { includeHeaders: false }, "D1", ["B1", "C1"]],
    [
      "in the exported order",
      { fields: ["qty", "price", "total"] },
      "C2",
      ["A2", "B2"],
    ],
  ])("writes a live formula %s", async (_case, options, ref, expected) => {
    const { cells } = await excel(FORMULA_PROPS, {
      ...options,
      escapeFormulas: false,
    });

    const formula = cells.get(ref)?.formula ?? "";
    expect(formula.match(/[A-Z]+\d+/g)?.sort()).toEqual(expected);
  });

  it("writes #REF! for a reference outside of the export", async () => {
    const { cells } = await excel(FORMULA_PROPS, {
      fields: ["name", "total"],
      escapeFormulas: false,
    });

    const cell = cells.get("B2");
    expect(`${cell?.formula ?? ""} ${cell?.text ?? ""}`).toContain("#REF!");
  });

  it.each<[string, boolean, string]>([
    ["=NOPE(1)", false, "#NAME?"],
    ["=1/0", true, "#DIV/0!"],
  ])(
    "writes %s as a value with escapeFormulas %s",
    async (total, escapeFormulas, text) => {
      const { cells } = await excel(
        { ...FORMULA_PROPS, rows: [{ id: 1, total }] },
        { fields: ["total"], escapeFormulas },
      );

      expect(cells.get("A2")).toMatchObject({ text, formula: null });
    },
  );

  it("writes a text that starts with = as text by default", async () => {
    const { cells } = await excel({
      rows: [{ id: 1, name: "=1+1", price: 1, qty: 1 }],
    });

    expect(cells.get("A2")?.formula).toBeNull();
    expect(cells.get("A2")?.text).toContain("=1+1");
  });

  it("puts rowsBefore and rowsAfter around the data", async () => {
    const { read } = await excel(
      {},
      {
        rowsBefore: [["Report", 2026]],
        rowsAfter: [["End"]],
        getRowsToExport: () => [2],
      },
    );

    expect(read("A1", "B1", "A2", "A3", "A4")).toEqual([
      "Report",
      "2026",
      "Name",
      "Banana",
      "End",
    ]);
  });

  it.each<[boolean | undefined, ReadonlyArray<string>]>([
    [undefined, ["Product", "Name", "Apple"]],
    [false, ["Name", "Apple", "Banana"]],
  ])("writes the group titles with %s", async (include, expected) => {
    const { read } = await excel(GROUPED, {
      includeColumnGroupsHeaders: include,
    });

    expect(read("A1", "A2", "A3")).toEqual(expected);
  });

  it("names the sheet and styles the columns", async () => {
    const { zip, sheet, cells } = await excel(
      {},
      {
        sheetName: "Orders",
        columnsStyles: {
          price: {
            numberFormat: "#,##0.0000",
            isBold: true,
            align: "center",
            width: 30,
          },
        },
      },
    );

    expect(zip).toContain('name="Orders"');
    expect(zip).toContain("#,##0.0000");
    expect(zip).toContain('horizontal="center"');
    expect(zip).toMatch(/<b\s*\/>|<b val=/);
    expect(cells.get("B2")?.style).toBeGreaterThan(0);
    const widths = Array.from(sheet.getElementsByTagName("col"), (col) =>
      col.getAttribute("width"),
    );
    expect(widths).toContain("30");
  });
});
