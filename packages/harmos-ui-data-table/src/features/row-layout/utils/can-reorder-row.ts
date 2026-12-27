import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

/** Whether a person can move the row now. The methods of the api ignore this check. */
export default function canReorderRow(table: Table, id: RowId): boolean {
  const { rowReordering, isRowReorderable } = table.store.getProps();
  if (rowReordering !== true || table.api.isPivotActive()) return false;
  // With a sort, the values decide the order.
  if (table.api.getSortModel().length > 0) return false;
  if (Object.keys(table.store.getState().editRows).length > 0) return false;
  const rowNode = table.selectors.rowTree().nodes.get(id) ?? null;
  if (rowNode == null) return false;
  if (rowNode.type !== "leaf" && rowNode.type !== "group") return false;
  if (isRowReorderable == null) return true;
  return isRowReorderable({ row: table.api.getRow(id), rowNode });
}
