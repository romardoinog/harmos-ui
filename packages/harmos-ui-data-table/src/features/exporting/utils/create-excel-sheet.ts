import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { toColumnLetters } from "../../formulas/utils/column-letters";
import { createFormulaError } from "../../formulas/utils/formula-values";
import { type RowId } from "../../rows/types";
import { type ExcelExportOptions, type ExcelExtraCell } from "../types";
import createExcelCellWriter, {
  type ExcelCellWriter,
} from "./create-excel-cell";
import { type ExcelStyles } from "./create-excel-styles";
import createFormulaWriter from "./create-formula-writer";
import getExportData, { type ExportData } from "./get-export-data";
import { getTitleSpans } from "./get-group-titles";
import readExportCell from "./read-export-cell";

const MAIN_NAMESPACE =
  "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

/** Excel measures a column in characters, with a margin of 5 pixels. */
const CHARACTER_WIDTH = 7;
const COLUMN_MARGIN = 5;

/** The deepest level of rows that Excel can close. */
const MAX_OUTLINE_LEVEL = 7;

const PLAIN_COLUMN = {
  type: "custom",
  hasFormatter: false,
  style: {},
} as const;

/** The rows of a sheet while it grows. */
interface SheetRows {
  xml: Array<string>;
  merges: Array<string>;
  maxLevel: number;
}

function addRow(
  rows: SheetRows,
  cells: ReadonlyArray<string>,
  outlineLevel = 0,
) {
  const number = rows.xml.length + 1;
  const outline = outlineLevel > 0 ? ` outlineLevel="${outlineLevel}"` : "";
  rows.xml.push(`<row r="${number}"${outline}>${cells.join("")}</row>`);
  rows.maxLevel = Math.max(rows.maxLevel, outlineLevel);
}

/** Returns the address of a cell in the row that comes next. */
function getNextAddress({ xml }: SheetRows, columnIndex: number) {
  return `${toColumnLetters(columnIndex + 1)}${xml.length + 1}`;
}

function addExtraRows(
  rows: SheetRows,
  extraRows: ReadonlyArray<ReadonlyArray<ExcelExtraCell>>,
  writer: ExcelCellWriter,
) {
  for (const extraRow of extraRows) {
    const cells = extraRow.map((value, index) => {
      const address = getNextAddress(rows, index);
      let text = value == null ? "" : String(value);
      if (value instanceof Date) text = value.toLocaleDateString();
      return writer.writeValue(address, { value, text }, PLAIN_COLUMN);
    });
    addRow(rows, cells);
  }
}

function addTitles(
  rows: SheetRows,
  { columns, groupTitles }: ExportData,
  options: { writer: ExcelCellWriter; includeHeaders: boolean },
) {
  const { writer, includeHeaders } = options;
  for (const titles of groupTitles) {
    const cells: Array<string> = [];
    for (const { title, start, length } of getTitleSpans(titles)) {
      if (title === "") continue;
      const address = getNextAddress(rows, start);
      const isMerged = length > 1;
      cells.push(
        writer.writeText(address, title, isMerged ? { align: "center" } : {}),
      );
      if (!isMerged) continue;
      const end = getNextAddress(rows, start + length - 1);
      rows.merges.push(`<mergeCell ref="${address}:${end}"/>`);
    }
    addRow(rows, cells);
  }
  if (!includeHeaders) return;
  const cells = columns.map(({ headerName }, index) =>
    writer.writeText(getNextAddress(rows, index), headerName),
  );
  addRow(rows, cells);
}

function addDataRows(
  table: Table,
  rows: SheetRows,
  data: ExportData,
  options: { writer: ExcelCellWriter } & Pick<
    ExcelExportOptions,
    "columnsStyles" | "escapeFormulas"
  >,
) {
  const { writer, columnsStyles = {}, escapeFormulas } = options;
  const getFormula =
    escapeFormulas === false
      ? createFormulaWriter(table, data, rows.xml.length)
      : null;
  const columns = data.columns.map((column) => {
    const { numberFormat, isBold, align } = columnsStyles[column.field] ?? {};
    const hasFormatter = column.valueFormatter != null;
    const style = { numberFormat, isBold, align };
    return { column, look: { type: column.type, hasFormatter, style } };
  });
  const { nodes } = table.selectors.rowTree();

  function writeCell(
    id: RowId,
    column: ColumnState,
    look: (typeof columns)[number]["look"],
    address: string,
  ) {
    const cell = readExportCell(table, id, column);
    const formula = getFormula?.(id, column) ?? null;
    if (formula == null) return writer.writeValue(address, cell, look);
    if (!formula.isBroken) {
      return writer.writeFormula(address, formula.text, cell, look);
    }
    const value = createFormulaError("#REF!", "The cell is not in the export.");
    const broken = { value, text: value.code };
    return writer.writeFormula(address, formula.text, broken, look);
  }

  for (const id of data.rowIds) {
    const cells = columns.map(({ column, look }, index) =>
      writeCell(id, column, look, getNextAddress(rows, index)),
    );
    const depth = nodes.get(id)?.depth ?? 0;
    addRow(rows, cells, Math.min(depth, MAX_OUTLINE_LEVEL));
  }
}

function getColumnsXml(
  columns: ReadonlyArray<ColumnState>,
  { columnsStyles = {} }: ExcelExportOptions,
) {
  if (columns.length === 0) return "";
  const items = columns.map(({ field, computedWidth }, index) => {
    const characters = (computedWidth - COLUMN_MARGIN) / CHARACTER_WIDTH;
    const width =
      columnsStyles[field]?.width ?? Math.max(1, Math.round(characters));
    return `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;
  });
  return `<cols>${items.join("")}</cols>`;
}

/** Returns the XML of the sheet with the titles, the rows of the table and the extra rows. */
export default function createExcelSheet(
  table: Table,
  options: ExcelExportOptions,
  styles: ExcelStyles,
): string {
  const { rowsBefore = [], rowsAfter = [], includeHeaders = true } = options;
  const data = getExportData(table, options);
  const writer = createExcelCellWriter(
    styles,
    options.escapeFormulas !== false,
  );
  const rows: SheetRows = { xml: [], merges: [], maxLevel: 0 };
  addExtraRows(rows, rowsBefore, writer);
  addTitles(rows, data, { writer, includeHeaders });
  addDataRows(table, rows, data, { ...options, writer });
  addExtraRows(rows, rowsAfter, writer);

  let merges = "";
  if (rows.merges.length > 0) {
    merges = `<mergeCells count="${rows.merges.length}">${rows.merges.join("")}</mergeCells>`;
  }
  return [
    `<worksheet xmlns="${MAIN_NAMESPACE}">`,
    // The table shows a group above its rows, and Excel expects it below them.
    '<sheetPr><outlinePr summaryBelow="0"/></sheetPr>',
    `<sheetFormatPr defaultRowHeight="15" outlineLevelRow="${rows.maxLevel}"/>`,
    getColumnsXml(data.columns, options),
    `<sheetData>${rows.xml.join("")}</sheetData>`,
    merges,
    "</worksheet>",
  ].join("");
}
