import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

/**
 * Lists the shown rows from one row to another, with both ends and in the order of the table.
 * Returns null if one of the two is not shown.
 */
export default function getRowsBetween(
  table: Table,
  startId: RowId,
  endId: RowId,
): ReadonlyArray<RowId> | null {
  const rowIds = table.selectors.visibleRowIds();
  const start = rowIds.indexOf(startId);
  const end = rowIds.indexOf(endId);
  if (start === -1 || end === -1) return null;
  return rowIds.slice(Math.min(start, end), Math.max(start, end) + 1);
}
