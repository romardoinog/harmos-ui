import { type Table } from "../../../core/table";
import { type PrintExportOptions } from "../types";
import getExportData, { type ExportData } from "./get-export-data";
import { getTitleSpans } from "./get-group-titles";
import readExportCell from "./read-export-cell";

/** The space in front of a row for each level of its group, in pixels. */
const LEVEL_INDENT = 16;

function addCell(
  row: HTMLTableRowElement,
  tagName: "td" | "th",
  text: string,
): HTMLTableCellElement {
  const cell = row.ownerDocument.createElement(tagName);
  // The text of a cell never becomes HTML.
  cell.textContent = text;
  row.append(cell);
  return cell;
}

function addTitles(
  element: HTMLTableElement,
  { columns, groupTitles }: ExportData,
  includeCheckboxes: boolean,
) {
  const head = element.createTHead();
  for (const titles of groupTitles) {
    const row = head.insertRow();
    if (includeCheckboxes) addCell(row, "td", "");
    for (const { title, length } of getTitleSpans(titles)) {
      const cell = addCell(row, title === "" ? "td" : "th", title);
      cell.colSpan = length;
      if (title !== "") cell.scope = "colgroup";
    }
  }
  const row = head.insertRow();
  if (includeCheckboxes) addCell(row, "td", "");
  for (const { headerName, headerAlign } of columns) {
    const cell = addCell(row, "th", headerName);
    cell.scope = "col";
    cell.style.textAlign = headerAlign;
  }
}

/** Creates a plain table with every exported row. The page itself holds only the rows in view. */
export default function createPrintTable(
  table: Table,
  printDocument: Document,
  options: PrintExportOptions,
): HTMLTableElement {
  const data = getExportData(table, options);
  const includeCheckboxes = options.includeCheckboxes === true;
  const element = printDocument.createElement("table");
  addTitles(element, data, includeCheckboxes);
  const body = element.createTBody();
  for (const id of data.rowIds) {
    const row = body.insertRow();
    if (includeCheckboxes) {
      addCell(row, "td", table.api.isRowSelected(id) ? "\u2611" : "\u2610");
    }
    const depth = table.api.getRowNode(id)?.depth ?? 0;
    for (const [index, column] of data.columns.entries()) {
      const { text } = readExportCell(table, id, column);
      const cell = addCell(row, "td", text);
      cell.style.textAlign = column.align;
      if (index === 0 && depth > 0) {
        cell.style.paddingInlineStart = `${(depth + 1) * LEVEL_INDENT}px`;
      }
    }
  }
  return element;
}
