import { beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import { type FormulaFunction } from "../../formulas/types";
import { FORMULA_FUNCTIONS } from "../../formulas/utils/get-function-map";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

/** Writes the one cell of a number column as CSV. `shown` is the text of its `valueFormatter`. */
function csvCell(
  value: number,
  shown: string | null,
  escapeFormulas?: boolean,
) {
  const { table } = createTable({
    label: "Items",
    columns: [
      {
        field: "amount",
        type: "number",
        valueFormatter: shown === null ? undefined : () => shown,
      },
    ],
    rows: [{ id: 1, amount: value }],
  });
  return table.api.getDataAsCsv({
    includeHeaders: false,
    delimiter: ";",
    escapeFormulas,
  });
}

describe("a CSV cell that shows another text than its number", () => {
  it("escapes the label of an option with a number as its value", async () => {
    const { table } = createTable({
      label: "Items",
      columns: [
        {
          field: "kind",
          type: "singleSelect",
          valueOptions: [{ value: 7, label: '=HYPERLINK("http://x","y")' }],
        },
      ],
      rows: [{ id: 1, kind: 7 }],
    });

    const text = await table.api.getDataAsCsv({ includeHeaders: false });

    expect(text).toBe(`"'=HYPERLINK(""http://x"",""y"")"`);
  });

  it.each([
    "=1+1",
    "@SUM(A1)",
    "-2+3",
    "+1*2",
    "-SUM(A1)",
    "-cmd|x!A0",
    "-A1!B2",
    "-1=1",
  ])("escapes the formatted text %s", async (shown) => {
    expect(await csvCell(5, shown)).toBe(`'${shown}`);
  });

  it.each<[number, string | null, string]>([
    [-5, null, "-5"],
    [-1e-7, "-1e-7", "-1e-7"],
    [-1234.5, "-₱1,234.50", "-₱1,234.50"],
    [-1234.5, "-1.234,50 €", "-1.234,50 €"],
    [-1234.5, "-1\u202f234,50\u00a0€", "-1\u202f234,50\u00a0€"],
    [-1234.5, "-1’234.50", "-1’234.50"],
    [-1200, "-1.2K", "-1.2K"],
    [0.05, "+5%", "+5%"],
    [-5, "-5 kg", "-5 kg"],
    [-10, "-10°C", "-10°C"],
    [-5, "-5 km/h", "-5 km/h"],
    [-12, "-12‰", "-12‰"],
    [-1.2e-5, "-1.2E-5", "-1.2E-5"],
    [-0.012, "-0.012°", "-0.012°"],
  ])("adds no apostrophe to %s shown as %s", async (value, shown, expected) => {
    expect(await csvCell(value, shown)).toBe(expected);
  });

  it.each(["-5 km/h(1)", "-1.2E-5|A1", "-10°C!A1", "-12‰=1", "-0.012°[1]"])(
    "escapes %s, which holds more than a number",
    async (shown) => {
      expect(await csvCell(-5, shown)).toBe(`'${shown}`);
    },
  );

  it.each([
    ["slashes between letters", `-${"a/".repeat(150_000)}(`],
    ["exponents", `-${"1E-".repeat(100_000)}(`],
    ["units", `-${"1°C ".repeat(75_000)}(`],
  ])("checks a hostile text of %s at once", async (_case, shown) => {
    const start = performance.now();

    const text = await csvCell(-1, shown);

    // The check takes milliseconds. The limit leaves room for a busy computer.
    expect(performance.now() - start).toBeLessThan(1000);
    expect(text.startsWith("'-")).toBe(true);
  });

  it("adds no apostrophe to a text that starts with one", async () => {
    // Only the clipboard adds one here, because only a paste takes it away again.
    expect(await csvCell(5, "'=1+1")).toBe("'=1+1");
  });

  it("writes the formatted text as it is with escapeFormulas false", async () => {
    expect(await csvCell(5, "=1+1", false)).toBe("=1+1");
  });

  it.each<[string, string]>([
    ["digits", `-${"1".repeat(200_000)}(`],
    ["spaces", `-${" ".repeat(200_000)}(`],
  ])("checks a long text of %s in a short time", async (_case, shown) => {
    const start = performance.now();

    const text = await csvCell(-1, shown);

    expect(performance.now() - start).toBeLessThan(2000);
    expect(text.startsWith("'-")).toBe(true);
  });
});

function readText(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

/**
 * Exports a row with `a` = 2 and a formula, with live formulas. Returns the cell of the formula,
 * `B2`.
 */
async function excelFormulaCell(
  result: string,
  props: Partial<DataTableProps> = {},
) {
  const { table } = createTable({
    label: "Items",
    columns: [
      { field: "a", type: "number" },
      { field: "result", type: "number", allowFormulas: true },
    ],
    rows: [{ id: 1, a: 2, result }],
    ...props,
  });
  const zip = await readText(
    await table.api.getDataAsExcel({ escapeFormulas: false }),
  );
  const start = zip.indexOf("<worksheet");
  const end = zip.indexOf("</worksheet>");
  if (start < 0 || end < 0) throw new Error("The file has no readable sheet.");
  const xml = zip.slice(start, end + "</worksheet>".length);
  const sheet = new DOMParser().parseFromString(xml, "application/xml");
  const cell = Array.from(sheet.getElementsByTagName("c")).find(
    (element) => element.getAttribute("r") === "B2",
  );
  if (cell === undefined) throw new Error("The sheet has no cell B2.");
  const formula = cell.getElementsByTagName("f")[0]?.textContent ?? null;
  return {
    formula: formula === null ? null : formula.replaceAll(" ", ""),
    value: cell.getElementsByTagName("v")[0]?.textContent ?? null,
  };
}

/** A function that gives the same number for any one or two arguments. */
function constant(functionName: string, result: number): FormulaFunction {
  return { functionName, minArgs: 1, maxArgs: 2, apply: () => result };
}

describe("a live formula in an Excel file", () => {
  it.each<[string, string]>([
    ["=ROUND(a)", "ROUND(A2,0)"],
    ["=ROUND(ROUND(a))", "ROUND(ROUND(A2,0),0)"],
    ["=ROUND(SUM(a,1))", "ROUND(SUM(A2,1),0)"],
    ["=ROUND(ROUND(a)+1,1)", "ROUND(ROUND(A2,0)+1,1)"],
  ])("gives ROUND its second argument in %s", async (source, expected) => {
    const cell = await excelFormulaCell(source);

    expect(cell.formula).toBe(expected);
  });

  it("keeps the two arguments of ROUND", async () => {
    const cell = await excelFormulaCell("=ROUND(a,1)");

    expect(cell.formula).toBe("ROUND(A2,1)");
  });

  it.each<[string, string, ReadonlyArray<FormulaFunction>, string]>([
    ["a function of the app", "=TAX(a)", [constant("TAX", 4)], "4"],
    [
      "a function of the app inside of a built-in one",
      "=SUM(TAX(a),1)",
      [constant("TAX", 4)],
      "5",
    ],
    ["a replaced SUM", "=SUM(a,1)", [constant("SUM", 100)], "100"],
    ["a replaced ROUND", "=ROUND(a)", [constant("ROUND", 7)], "7"],
  ])("writes the value for %s", async (_case, source, own, value) => {
    const cell = await excelFormulaCell(source, {
      formulaFunctions: [...FORMULA_FUNCTIONS, ...own],
    });

    expect(cell).toEqual({ formula: null, value });
  });

  it("keeps a built-in function live beside the functions of the app", async () => {
    const cell = await excelFormulaCell("=SUM(a,1)", {
      formulaFunctions: [...FORMULA_FUNCTIONS, constant("TAX", 4)],
    });

    expect(cell.formula).toBe("SUM(A2,1)");
  });

  it("writes a formula with many calls of ROUND in a short time", async () => {
    // Excel accepts at most 255 arguments for one function.
    const calls = 250;
    const source = `=SUM(${Array(calls).fill("ROUND(a)").join(",")})`;
    const start = performance.now();

    const cell = await excelFormulaCell(source);

    expect(performance.now() - start).toBeLessThan(3000);
    expect(cell.formula).toBe(
      `SUM(${Array(calls).fill("ROUND(A2,0)").join(",")})`,
    );
  });
});

describe("off-page retained selections in default exports", () => {
  it("exports zero data rows when all selected rows are unloaded, only selected rows when loaded, and filtered rows when nothing is selected", async () => {
    const base: DataTableProps = {
      label: "Server",
      columns: [{ field: "name", headerName: "Name" }],
      rows: [{ id: 1, name: "Alice" }],
      paginationMode: "server",
      rowCount: 2,
      pageSizeOptions: [1, 10],
      initialState: {
        pagination: { paginationModel: { page: 0, pageSize: 1 } },
      },
      keepNonExistentRowsSelected: true,
    };
    const controller = createTable(base);
    controller.start();
    const { api } = controller.table;

    api.selectRow(1, true);
    api.setPage(1);
    controller.updateProps({ ...base, rows: [{ id: 2, name: "Bob" }] });

    // All selected rows (id 1) are unloaded -> default export has zero data rows.
    expect(await api.getDataAsCsv({ includeHeaders: false })).toBe("");
    expect(await api.getDataAsCsv()).toBe("Name");

    // Selecting a loaded row exports only that loaded selection.
    api.selectRow(2, true);
    expect(await api.getDataAsCsv({ includeHeaders: false })).toBe("Bob");

    // Clearing the selection exports the filtered rows.
    const client = createTable({
      label: "Client",
      columns: [{ field: "name", headerName: "Name" }],
      rows: [
        { id: 1, name: "Alice" },
        { id: 2, name: "Bob" },
      ],
      filterModel: {
        items: [{ field: "name", operator: "contains", value: "li" }],
      },
    });
    client.start();
    expect(await client.table.api.getDataAsCsv({ includeHeaders: false })).toBe(
      "Alice",
    );
  });
});
