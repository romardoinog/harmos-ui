import { type Table } from "../../../core/table";
import { escapeFormula } from "../../../core/utils/formula-escape";
import getCellText from "../../../core/utils/get-cell-text";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import { type CsvExportOptions } from "../types";
import getExportData from "./get-export-data";
import readExportCell, {
  type ExportCell,
  readExportContent,
} from "./read-export-cell";

const LINE_END = "\r\n";

type CellWriter = (text: string, value: unknown) => string;

function createCellWriter({
  delimiter = ",",
  escapeFormulas = true,
}: CsvExportOptions): CellWriter {
  return (text, value) => {
    const safeText = escapeFormulas ? escapeFormula(text, value) : text;
    const needsQuotes =
      /["\r\n]/.test(safeText) || safeText.includes(delimiter);
    return needsQuotes ? `"${safeText.replaceAll('"', '""')}"` : safeText;
  };
}

/** Reads a cell without the `valueFormatter` and without the labels of options. */
function readRawCell(table: Table, id: RowId, column: ColumnState): ExportCell {
  const content = readExportContent(table, id, column);
  const { value } = content;
  let text = "";
  if (Array.isArray(value)) text = value.join(column.separator ?? ",");
  else if (value instanceof Date) {
    text = Number.isNaN(value.getTime()) ? "" : value.toISOString();
  } else if (value != null) {
    // A formula that failed is an object, and its text is the code of the error.
    const isObject = typeof value === "object";
    text = isObject ? getCellText(table, id, column, content) : String(value);
  }
  return { value, text };
}

function usesRawValues(table: Table) {
  const { ignoreValueFormatterDuringExport: ignored } = table.store.getProps();
  return typeof ignored === "object" ? ignored.csvExport === true : ignored;
}

/** Returns the table as CSV text, without a byte order mark. */
export default function createCsv(
  table: Table,
  options: CsvExportOptions,
): string {
  const { delimiter = ",", includeHeaders = true } = options;
  const { columns, groupTitles, rowIds } = getExportData(table, options);
  const write = createCellWriter(options);
  const readCsvCell =
    usesRawValues(table) === true ? readRawCell : readExportCell;
  const lines: Array<string> = [];
  for (const titles of groupTitles) {
    const cells = titles.map((item) => write(item?.title ?? "", null));
    lines.push(cells.join(delimiter));
  }
  if (includeHeaders) {
    const cells = columns.map(({ headerName }) => write(headerName, null));
    lines.push(cells.join(delimiter));
  }
  for (const id of rowIds) {
    const cells: Array<string> = [];
    for (const column of columns) {
      const { text, value } = readCsvCell(table, id, column);
      cells.push(write(text, value));
    }
    lines.push(cells.join(delimiter));
  }
  return lines.join(LINE_END);
}
