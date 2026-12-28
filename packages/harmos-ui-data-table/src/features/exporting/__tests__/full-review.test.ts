import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import createTable from "../../../core/create-table";
import { type DataTableProps } from "../../../types/props";
import loadFormulaRuntime from "../../formulas/utils/load-formula-runtime";
import { type ExcelExportOptions } from "../types";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const cleanups: Array<() => void> = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function setup(props: Partial<DataTableProps>) {
  const { table, start } = createTable({
    label: "Items",
    columns: [{ field: "name" }],
    rows: [{ id: 1, name: "Apple" }],
    ...props,
  });
  cleanups.push(start());
  return table.api;
}

function readText(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

/** Exports a table to Excel. Returns the XML of the sheet and a reader of its cells. */
async function excel(
  props: Partial<DataTableProps>,
  options?: ExcelExportOptions,
) {
  const zip = await readText(await setup(props).getDataAsExcel(options));
  const start = zip.indexOf("<worksheet");
  const end = zip.indexOf("</worksheet>");
  if (start < 0 || end < 0) throw new Error("The file has no readable sheet.");
  const xml = zip.slice(start, end + "</worksheet>".length);
  const sheet = new DOMParser().parseFromString(xml, "application/xml");
  const readCell = (address: string) => {
    const cell = Array.from(sheet.getElementsByTagName("c")).find(
      (element) => element.getAttribute("r") === address,
    );
    if (cell === undefined) throw new Error(`The sheet has no ${address}.`);
    const type = cell.getAttribute("t");
    const tagName = type === "inlineStr" ? "is" : "v";
    return {
      type,
      formula: cell.getElementsByTagName("f")[0]?.textContent ?? null,
      text: cell.getElementsByTagName(tagName)[0]?.textContent ?? null,
    };
  };
  return { xml, readCell };
}

describe("a formula cell in an Excel file with live formulas", () => {
  /** Exports one formula. `status` is in column A, `due` in B, `p` in C and the formula in D. */
  async function formulaCell(formula: string) {
    const { readCell } = await excel(
      {
        columns: [
          {
            field: "status",
            type: "singleSelect",
            valueOptions: [
              { value: "in_progress", label: "In progress" },
              { value: "done", label: "Done" },
            ],
          },
          { field: "due", type: "date" },
          { field: "p", valueFormatter: (value) => `${String(value)} pcs` },
          { field: "f", allowFormulas: true },
        ],
        rows: [
          {
            id: 1,
            status: "in_progress",
            due: new Date(2026, 0, 5),
            p: "4",
            f: formula,
          },
        ],
      },
      { escapeFormulas: false },
    );
    return readCell("D2");
  }

  it.each<[string, string, string]>([
    [
      "compares the value of a column with labels",
      '=IF(status="in_progress",1,0)',
      "1",
    ],
    ["joins a date to a text", '="Due "&due', "Due 2026-01-05"],
    ["calculates with a column with formatted texts", "=p*2", "8"],
  ])("holds the value if the formula %s", async (_case, formula, text) => {
    expect(await formulaCell(formula)).toMatchObject({ formula: null, text });
  });

  it.each<[string, string, string]>([
    ["adds days to a date", "=due+1", "B2+1"],
    [
      "joins the shown text of a column with labels",
      '=FORMATTED(status)&"!"',
      'A2&"!"',
    ],
  ])("keeps the formula if it %s", async (_case, formula, expected) => {
    const cell = await formulaCell(formula);

    expect(cell.formula?.replaceAll(" ", "")).toBe(expected);
  });

  it("holds 0 for the sum of a column without rows", async () => {
    const { xml, readCell } = await excel(
      {
        columns: [
          { field: "a", type: "number" },
          { field: "f", type: "number", allowFormulas: true },
        ],
        rows: [],
        pinnedRows: {
          bottom: [{ id: "total", f: '=SUM(COLUMN_VALUES("a"))' }],
        },
      },
      { escapeFormulas: false },
    );

    expect(readCell("B2").text).toBe("0");
    expect(xml).not.toContain("#REF!");
  });
});

describe("the states of an Excel export", () => {
  it("lets the page work between pending and finished, in each export", async () => {
    const steps: Array<string> = [];
    const api = setup({
      onExcelExportStateChange(state) {
        steps.push(state);
        if (state === "pending") setTimeout(() => steps.push("timer"), 0);
      },
    });

    await api.getDataAsExcel();
    expect(steps).toEqual(["pending", "timer", "finished"]);

    steps.length = 0;
    await api.getDataAsExcel();
    expect(steps).toEqual(["pending", "timer", "finished"]);
  });

  it("reports finished after a sheet that throws", async () => {
    const steps: Array<string> = [];
    const api = setup({
      onExcelExportStateChange: (state) => steps.push(state),
    });

    const file = api.getDataAsExcel({
      getRowsToExport: () => {
        steps.push("sheet");
        throw new Error("no rows");
      },
    });

    await expect(file).rejects.toThrow("no rows");
    expect(steps).toEqual(["pending", "sheet", "finished"]);
  });
});

describe("the page to print", () => {
  /** Replaces `print` of each frame that the export adds, because jsdom cannot print. */
  function watchPrint() {
    const frames: Array<HTMLIFrameElement> = [];
    const print = vi.fn();
    const observer = new MutationObserver((records) => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (!(node instanceof HTMLIFrameElement)) continue;
          frames.push(node);
          if (node.contentWindow) node.contentWindow.print = print;
        }
      }
    });
    observer.observe(document.body, { childList: true });
    cleanups.push(() => {
      observer.disconnect();
      for (const frame of frames) frame.remove();
    });
    return { frames, print };
  }

  it("gives every style the nonce of the page", async () => {
    const pageStyle = document.createElement("style");
    pageStyle.setAttribute("nonce", "abc");
    document.head.append(pageStyle);
    cleanups.push(() => pageStyle.remove());
    const { frames, print } = watchPrint();
    const css = "td { color: rgb(1, 2, 3); }";

    await setup({}).exportDataAsPrint({ pageStyle: css });

    expect(print).toHaveBeenCalledTimes(1);
    const printDocument = frames[0]?.contentDocument;
    if (printDocument == null) throw new Error("The export added no frame.");
    const styles = Array.from(printDocument.querySelectorAll("style"));
    expect(styles.map(({ textContent }) => textContent)).toContain(css);
    for (const style of styles) expect(style.nonce).toBe("abc");
  });
});

describe("a date before 1900 in an Excel file", () => {
  it("is the shown text and not a number", async () => {
    const day = new Date(2026, 0, 5);
    day.setFullYear(26);

    const { readCell } = await excel({
      columns: [
        { field: "day", type: "date", valueFormatter: () => "5 January 26" },
      ],
      rows: [{ id: 1, day }],
    });

    expect(readCell("A2")).toEqual({
      type: "inlineStr",
      formula: null,
      text: "5 January 26",
    });
  });
});
