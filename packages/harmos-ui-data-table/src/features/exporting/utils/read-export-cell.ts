import { type Table } from "../../../core/table";
import getCellText from "../../../core/utils/get-cell-text";
import readCell, { type CellContent } from "../../../core/utils/read-cell";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";

/** The value of a cell and the text that the table shows for it. */
export interface ExportCell {
  value: unknown;
  text: string;
}

/**
 * Reads what a cell holds for an export, before it becomes a text. The column of a group holds the
 * key of the group, because the grouping column is not in the export.
 */
export function readExportContent(
  table: Table,
  id: RowId,
  column: ColumnState,
): CellContent {
  const content = readCell(table, id, column);
  if (content.value != null) return content;
  const node = table.selectors.rowTree().nodes.get(id) ?? null;
  if (node?.type !== "group" || node.groupingField !== column.field) {
    return content;
  }
  return { ...content, value: node.groupingKey };
}

/** Reads the value and the shown text of one cell for an export. */
export default function readExportCell(
  table: Table,
  id: RowId,
  column: ColumnState,
): ExportCell {
  const content = readExportContent(table, id, column);
  return {
    value: content.value,
    text: getCellText(table, id, column, content),
  };
}
