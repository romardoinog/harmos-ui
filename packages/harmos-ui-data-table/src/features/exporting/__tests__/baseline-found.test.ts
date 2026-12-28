import { afterEach, beforeAll, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const cleanups: Array<() => void> = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function readText(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

/** Exports a table to Excel with live formulas. Returns one cell of the sheet. */
async function exportCell(
  props: Pick<DataTableProps, "columns" | "rows"> & Partial<DataTableProps>,
  address: string,
) {
  const { table, start } = createTable({ label: "Items", ...props });
  cleanups.push(start());
  const file = await table.api.getDataAsExcel({ escapeFormulas: false });
  const zip = await readText(file);
  const from = zip.indexOf("<worksheet");
  const to = zip.indexOf("</worksheet>");
  if (from < 0 || to < 0) throw new Error("The file has no readable sheet.");
  const xml = zip.slice(from, to + "</worksheet>".length);
  const sheet = new DOMParser().parseFromString(xml, "application/xml");
  const cell = Array.from(sheet.getElementsByTagName("c")).find(
    (element) => element.getAttribute("r") === address,
  );
  if (cell === undefined) throw new Error(`The sheet has no ${address}.`);
  return {
    // A number has no type in the file.
    type: cell.getAttribute("t"),
    formula: cell.getElementsByTagName("f")[0]?.textContent ?? null,
    text: cell.getElementsByTagName("v")[0]?.textContent ?? null,
  };
}

describe("a formula over a whole column with group rows in between", () => {
  /** Exports the sum of `a`. `a` is in column A, and the formula in C of the first row of the app. */
  function exportSum(props: Partial<DataTableProps>) {
    return exportCell(
      {
        columns: [
          { field: "a", type: "number" },
          { field: "b", type: "number" },
          { field: "f", type: "number", allowFormulas: true },
          { field: "k" },
        ],
        rows: [
          { id: 1, a: 1, b: 10, k: "x", f: '=SUM(COLUMN_VALUES("a"))' },
          { id: 2, a: 2, b: 20, k: "x", f: null },
          { id: 3, a: 3, b: 30, k: "y", f: null },
        ],
        ...props,
      },
      "C3",
    );
  }

  it.each<[string, Partial<DataTableProps>]>([
    [
      "a total in the column",
      { rowGroupingModel: ["k"], aggregationModel: { a: "sum" } },
    ],
    ["their key in the column", { rowGroupingModel: ["a"] }],
  ])("holds the value if the group rows hold %s", async (_case, props) => {
    expect(await exportSum(props)).toEqual({
      type: null,
      formula: null,
      text: "6",
    });
  });

  it.each<[string, Partial<DataTableProps>]>([
    ["no total", { rowGroupingModel: ["k"] }],
    [
      "a total in another column only",
      { rowGroupingModel: ["k"], aggregationModel: { b: "sum" } },
    ],
  ])("stays a formula if the group rows hold %s", async (_case, props) => {
    // Row 2 is the group x, and row 5 is the group y.
    const { formula, text } = await exportSum(props);
    // A fixed row, such as `A$3`, names the same cell.
    expect(formula?.replaceAll("$", "")).toBe("SUM(A3:A6)");
    expect(text).toBe("6");
  });
});

describe("a formula over the shown rows of a tree", () => {
  it("is #REF! if a row of a closed parent stands between them in the sheet", async () => {
    const range =
      "RANGE_REF(COLUMN_FROM(1),ROW_FROM(1),COLUMN_TO(1),ROW_TO(2))";
    // The sheet has the names of the tree in A, `a` in B and the formula in C.
    const cell = await exportCell(
      {
        columns: [
          { field: "a", type: "number" },
          { field: "f", type: "number", allowFormulas: true },
        ],
        rows: [
          { id: 1, path: ["A"], a: 1, f: null },
          { id: 2, path: ["A", "B"], a: 2, f: null },
          { id: 3, path: ["C"], a: 4, f: `=SUM(${range})` },
        ],
        treeData: true,
        getTreeDataPath: (row) => {
          const path: unknown = Reflect.get(row, "path");
          return Array.isArray(path) ? path.map(String) : [];
        },
      },
      "C4",
    );

    expect(cell).toMatchObject({ type: "e", text: "#REF!" });
    expect(cell.formula ?? "").not.toMatch(/[A-Z]\$?\d/);
  });
});
